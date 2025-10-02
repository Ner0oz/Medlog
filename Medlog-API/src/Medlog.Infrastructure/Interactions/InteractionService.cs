using System.Collections.Generic;
using System.Data;
using System.Globalization;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Infrastructure.Interactions;

public sealed class InteractionService : IInteractionService
{
    private readonly string _connString;

    public InteractionService(MedlogDbContext db)
    {
        _connString = db.Database.GetConnectionString()
            ?? throw new System.Exception("No DB connection string configured.");
    }

public async Task<CheckInteractionsResponse> CheckAsync(IReadOnlyList<string> names, CancellationToken ct)
{
    // ---- sanitize ----
    var clean = names
        .Where(s => !string.IsNullOrWhiteSpace(s))
        .Select(s => s.Trim())
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToList();

    if (clean.Count < 2)
        return new(new(), new());

    // normalize like ingest
    var norms = clean.Select(Norm)
                     .Where(n => n.Length > 0)
                     .Distinct(StringComparer.Ordinal)
                     .ToList();

    // cache key (order-insensitive)
    var namesHash = Sha256Hex(string.Join(",", norms.OrderBy(x => x, StringComparer.Ordinal)));
    var cached = await TryReadCacheAsync(namesHash, ct);
    if (cached is not null) return cached;

    await using var conn = new NpgsqlConnection(_connString);
    await conn.OpenAsync(ct);

    // ---- resolve each input to a set of IDs + canonical names ----
    static async Task<List<(string id, string name)>> ResolveAllAsync(
        NpgsqlConnection conn, string norm, CancellationToken ct)
    {
        const string sql = """
        select dn.drugbank_id, d.name
        from public.drug_names dn
        join public.drugs d on d.drugbank_id = dn.drugbank_id
        where dn.name_norm = @n
        """;
        var list = new List<(string id, string name)>();
        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("n", norm);
        await using var rd = await cmd.ExecuteReaderAsync(ct);
        while (await rd.ReadAsync(ct))
            list.Add((rd.GetString(0), rd.GetString(1)));
        return list;
    }

    // per-input resolved groups
    var groups = new List<(string input, string norm, List<(string id, string name)> ids)>(clean.Count);
    foreach (var input in clean)
    {
        var n = Norm(input);
        var ids = await ResolveAllAsync(conn, n, ct);
        groups.Add((input, n, ids));
    }

    // ---- notFound based on each input ----
    var notFound = groups.Where(g => g.ids.Count == 0).Select(g => g.input).ToList();

    // if fewer than 2 inputs resolved, return empty (but cache it)
    if (groups.Count(g => g.ids.Count > 0) < 2)
    {
        var empty = new CheckInteractionsResponse(new(), notFound);
        await WriteCacheAsync(namesHash, empty, ct);
        return empty;
    }

    // ---- name lookup (id -> canonical) ----
    var idToName = new Dictionary<string, string>(StringComparer.Ordinal);
    foreach (var g in groups)
        foreach (var (id, name) in g.ids)
            idToName[id] = name;

    // ---- build only cross-group pairs (i<j) ----
    var pairs = new List<(string a, string b)>();
    for (int i = 0; i < groups.Count; i++)
    {
        if (groups[i].ids.Count == 0) continue;
        for (int j = i + 1; j < groups.Count; j++)
        {
            if (groups[j].ids.Count == 0) continue;

            foreach (var (idA, _) in groups[i].ids)
            foreach (var (idB, _) in groups[j].ids)
            {
                if (idA == idB) continue;
                var a = string.CompareOrdinal(idA, idB) < 0 ? idA : idB;
                var b = a == idA ? idB : idA;
                pairs.Add((a, b));
            }
        }
    }

    var results = new List<InteractionResultDto>(capacity: pairs.Count);
    if (pairs.Count > 0)
    {
        // de-dup pairs
        pairs = pairs.Distinct().ToList();

        var sb = new StringBuilder(
            "select p.a_id, p.b_id, (i.a_id is not null) as found, " +
            "coalesce(i.severity,'unknown') as severity, i.summary " +
            "from (values ");

        var parms = new List<NpgsqlParameter>(pairs.Count * 2);
        for (int k = 0; k < pairs.Count; k++)
        {
            if (k > 0) sb.Append(",");
            var pa = new NpgsqlParameter($"a{k}", pairs[k].a);
            var pb = new NpgsqlParameter($"b{k}", pairs[k].b);
            parms.Add(pa); parms.Add(pb);
            sb.Append($"(@{pa.ParameterName}, @{pb.ParameterName})");
        }

        sb.Append(") as p(a_id,b_id) " +
                  "left join public.interactions i on i.a_id = p.a_id and i.b_id = p.b_id");

        await using var cmdPairs = new NpgsqlCommand(sb.ToString(), conn);
        cmdPairs.Parameters.AddRange(parms.ToArray());

        await using var rd3 = await cmdPairs.ExecuteReaderAsync(ct);
        while (await rd3.ReadAsync(ct))
        {
            var aId  = rd3.GetString(0);
            var bId  = rd3.GetString(1);
            var found = rd3.GetBoolean(2);
            var sev   = rd3.GetString(3);
            var sum   = rd3.IsDBNull(4) ? null : rd3.GetString(4);

            if (!found) continue;
            if (string.Equals(sev, "unknown", StringComparison.OrdinalIgnoreCase)) continue;

            var aName = idToName.TryGetValue(aId, out var an) ? an : aId;
            var bName = idToName.TryGetValue(bId, out var bn) ? bn : bId;

            results.Add(new InteractionResultDto(
                A: aName,
                B: bName,
                Severity: sev,
                Summary: sum,
                Found: true
            ));
        }
    }

    var payload = new CheckInteractionsResponse(results, notFound);
    await WriteCacheAsync(namesHash, payload, ct);
    return payload;
}


    // ---------- cache helpers (each opens its own connection) ----------
    async Task<CheckInteractionsResponse?> TryReadCacheAsync(string namesHash, CancellationToken ct)
    {
        try
        {
            await using var conn = new NpgsqlConnection(_connString);
            await conn.OpenAsync(ct);

            await using var cmd = new NpgsqlCommand("""
                select result_json
                from public.interaction_cache
                where names_hash = @h and (expires_at is null or expires_at > now())
                limit 1
            """, conn);
            cmd.Parameters.AddWithValue("h", namesHash);
            var json = (string?)await cmd.ExecuteScalarAsync(ct);
            if (json is null) return null;

            return System.Text.Json.JsonSerializer.Deserialize<CheckInteractionsResponse>(json);
        }
        catch
        {
            return null;
        }
    }

    async Task WriteCacheAsync(string namesHash, CheckInteractionsResponse res, CancellationToken ct)
    {
        try
        {
            await using var conn = new NpgsqlConnection(_connString);
            await conn.OpenAsync(ct);

            var json = System.Text.Json.JsonSerializer.Serialize(res);

            await using var cmd = new NpgsqlCommand("""
                insert into public.interaction_cache (names_hash, request_json, result_json, expires_at)
                values (@h, '{}'::jsonb, @r::jsonb, now() + interval '7 days')
                on conflict (names_hash)
                do update set result_json = excluded.result_json,
                              expires_at = excluded.expires_at
            """, conn);
            cmd.Parameters.AddWithValue("h", namesHash);
            cmd.Parameters.AddWithValue("r", json);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        catch
        {
            // best-effort cache; ignore errors
        }
    }

    // ---------- normalization helpers (same as ingest) ----------
    static string StripDiacritics(string text)
    {
        var norm = text.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(norm.Length);
        foreach (var c in norm)
        {
            var cat = CharUnicodeInfo.GetUnicodeCategory(c);
            if (cat != UnicodeCategory.NonSpacingMark) sb.Append(c);
        }
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    static readonly Regex NonWordDigits = new(@"[^a-z0-9]+", RegexOptions.Compiled);

    static string Norm(string s)
    {
        s = StripDiacritics(s).ToLowerInvariant();
        s = Regex.Replace(s, @"\s+", " ").Trim();
        s = NonWordDigits.Replace(s, ""); // compact like ingest
        return s;
    }

    static string Sha256Hex(string s)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(s));
        var sb = new StringBuilder(bytes.Length * 2);
        foreach (var b in bytes) sb.Append(b.ToString("x2"));
        return sb.ToString();
    }
}
