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
        var clean = names
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .Distinct(System.StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (clean.Count < 2)
            return new(new(), new());

        // 1) normalize (same as ingest)
        var norms = clean.Select(Norm)
                         .Where(n => n.Length > 0)
                         .Distinct(System.StringComparer.Ordinal)
                         .ToList();

        // 2) cache key (order-insensitive)
        var namesHash = Sha256Hex(string.Join(",", norms.OrderBy(x => x, System.StringComparer.Ordinal)));

        // 3) cache
        var cached = await TryReadCacheAsync(namesHash, ct);
        if (cached is not null) return cached;

        // 4) resolve EACH input → list of IDs + canonical names
        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        // Build a fixed “2 inputs” view so we preserve which IDs came from which name
        // (We use the first two cleaned names; if more were passed, we still only compare the first two.)
        var inA = clean[0];
        var inB = clean[1];
        var nA  = Norm(inA);
        var nB  = Norm(inB);

        // Resolve function for a single normalized input → multiple IDs (aliases/salts) + canonical names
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

        var idsA = await ResolveAllAsync(conn, nA, ct); // all IDs tied to input A
        var idsB = await ResolveAllAsync(conn, nB, ct); // all IDs tied to input B

        // Compute notFound precisely (based on whether each input resolved to at least one ID)
        var notFound = new List<string>();
        if (idsA.Count == 0) notFound.Add(inA);
        if (idsB.Count == 0) notFound.Add(inB);

        // If either input didn’t resolve → empty results (and cache it)
        if (idsA.Count == 0 || idsB.Count == 0)
        {
            var empty = new CheckInteractionsResponse(new(), notFound);
            await WriteCacheAsync(namesHash, empty, ct);
            return empty;
        }

        // 5) Build ONLY cross-product pairs A×B (never within the same input)
        var pairs = new List<(string a, string b)>(idsA.Count * idsB.Count);
        foreach (var (idA, _) in idsA)
        foreach (var (idB, _) in idsB)
        {
            var a = string.CompareOrdinal(idA, idB) < 0 ? idA : idB;
            var b = a == idA ? idB : idA;
            pairs.Add((a, b));
        }

        // 6) Query interactions for those pairs; include found flag and severity/summary
        var results = new List<InteractionResultDto>(capacity: pairs.Count);

        if (pairs.Count > 0)
        {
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

            // We’ll need a fast ID→name lookup for pretty output
            var idToName = new Dictionary<string, string>(System.StringComparer.Ordinal);
            foreach (var (id, name) in idsA) idToName[id] = name;
            foreach (var (id, name) in idsB) idToName[id] = name;

            await using var rd3 = await cmdPairs.ExecuteReaderAsync(ct);
            while (await rd3.ReadAsync(ct))
            {
                var aId  = rd3.GetString(0);
                var bId  = rd3.GetString(1);
                var found = rd3.GetBoolean(2);
                var sev   = rd3.GetString(3);
                var sum   = rd3.IsDBNull(4) ? null : rd3.GetString(4);

                // Only include real interactions; optionally drop 'unknown'
                if (!found) continue;
                if (string.Equals(sev, "unknown", System.StringComparison.OrdinalIgnoreCase)) continue;

                results.Add(new InteractionResultDto(
                    A: idToName.TryGetValue(aId, out var aName) ? aName : aId,
                    B: idToName.TryGetValue(bId, out var bName) ? bName : bId,
                    Severity: sev,
                    Summary: sum,
                    Found: true
                ));
            }
        }

        var payload2 = new CheckInteractionsResponse(results, notFound);
        await WriteCacheAsync(namesHash, payload2, ct);
        return payload2;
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
