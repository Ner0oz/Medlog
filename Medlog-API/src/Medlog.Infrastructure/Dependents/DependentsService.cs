// Medlog.Infrastructure/Dependents/DependentsService.cs
using System.Security.Cryptography;
using System.Text;
using Medlog.Application.Common;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Infrastructure.Dependents;

// NOTE: Ensure your Domain.Abstractions.Services has:
//   Task<LinkCodeResponse> CreateLinkCodeAsync(int ttlMinutes, CancellationToken ct);
//   public sealed class LinkCodeResponse { public string Code {get;init;} = default!; public DateTimeOffset ExpiresAt {get;init;} }
// alongside the already-existing LinkAsync/ListAsync/RemoveAsync.
public sealed class DependentsService : IDependentsService
{
    private readonly string _conn;
    private readonly ICurrentUser _current;
    private readonly ISubjectAccessService _access;

    public DependentsService(MedlogDbContext db, ICurrentUser current, ISubjectAccessService access)
    {
        _conn = db.Database.GetConnectionString() ?? throw new Exception("No DB conn string");
        _current = current;
        _access = access;
    }

    // ====== IDependentsService ======
    public async Task<LinkCodeResponse> CreateLinkCodeAsync(int ttlMinutes, CancellationToken ct)
    {
        var subjectId = await GetSelfSubjectIdAsync(ct);

        var plain = GenerateHumanCode(8);
        var codeHash = Sha256Bytes(plain);
        var salt = RandomBytes(16); // stored for future schemes; lookup is by code_hash
        var expires = DateTimeOffset.UtcNow.AddMinutes(Math.Max(1, ttlMinutes));

        await using var conn = new NpgsqlConnection(_conn);
        await conn.OpenAsync(ct);

        await using (var cmd = new NpgsqlCommand("""
            insert into public.subject_link_codes
                (subject_id, code_hash, salt, created_at, expires_at, uses_max, uses_count)
            values
                (@sid, @hash, @salt, now(), @exp, 1, 0)
        """, conn))
        {
            cmd.Parameters.AddWithValue("sid", subjectId);
            cmd.Parameters.AddWithValue("hash", codeHash);
            cmd.Parameters.AddWithValue("salt", salt);
            cmd.Parameters.AddWithValue("exp", expires);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        return new LinkCodeResponse { Code = plain, ExpiresAt = expires };
    }

    public async Task<LinkDependentResult> LinkAsync(string code, string relation, CancellationToken ct)
    {
        var caretakerUserId = _current.UserId;
        var codeHash = Sha256Bytes(code);

        await using var conn = new NpgsqlConnection(_conn);
        await conn.OpenAsync(ct);

        Guid rowId;
        Guid subjectId;
        DateTimeOffset expiresAt;
        int usesMax, usesCount;
        DateTimeOffset? consumedAt;

        await using (var cmd = new NpgsqlCommand("""
            select id, subject_id, expires_at, uses_max, uses_count, consumed_at
            from public.subject_link_codes
            where code_hash = @hash
            limit 1
        """, conn))
        {
            cmd.Parameters.AddWithValue("hash", codeHash);
            await using var rd = await cmd.ExecuteReaderAsync(ct);
            if (!await rd.ReadAsync(ct))
                throw new InvalidRequestException("Invalid code.");

            rowId     = rd.GetGuid(0);
            subjectId = rd.GetGuid(1);
            expiresAt = rd.GetFieldValue<DateTimeOffset>(2);
            usesMax   = rd.GetInt32(3);
            usesCount = rd.GetInt32(4);
            consumedAt = rd.IsDBNull(5) ? (DateTimeOffset?)null : rd.GetFieldValue<DateTimeOffset>(5);
        }

        if (expiresAt <= DateTimeOffset.UtcNow)
            throw new InvalidRequestException("Code expired.");
        if (usesCount >= usesMax || consumedAt is not null)
            throw new InvalidRequestException("Code already used.");

        // Prevent linking your own self
        var selfSubjectId = await GetSelfSubjectIdAsync(ct);
        if (subjectId == selfSubjectId)
            throw new InvalidRequestException("Cannot link yourself as your own dependent.");

        // Grant access
        await using (var cmd = new NpgsqlCommand("""
            insert into public.subject_access (user_id, subject_id, role, relationship)
            values (@uid, @sid, 'editor', @rel)
            on conflict (user_id, subject_id) do nothing
        """, conn))
        {
            cmd.Parameters.AddWithValue("uid", caretakerUserId);
            cmd.Parameters.AddWithValue("sid", subjectId);
            cmd.Parameters.AddWithValue("rel", relation); // expect canonical values (e.g., 'father','mother','other')
            await cmd.ExecuteNonQueryAsync(ct);
        }

        // Consume (single-use default)
        await using (var cmd = new NpgsqlCommand("""
            update public.subject_link_codes
               set uses_count = uses_count + 1,
                   consumed_at = case when uses_count + 1 >= uses_max then now() else consumed_at end
             where id = @id
        """, conn))
        {
            cmd.Parameters.AddWithValue("id", rowId);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        var displayName = await ResolveSubjectDisplayNameAsync(conn, subjectId, ct);

        return new LinkDependentResult
        {
            SubjectId = subjectId,
            Name = displayName,
            Relation = relation,
            Avatar = null
        };
    }

public async Task<IReadOnlyList<DependentListItem>> ListAsync(CancellationToken ct)
{
    await using var conn = new NpgsqlConnection(_conn);
    await conn.OpenAsync(ct);

    // Return all subjects the current user can access EXCEPT their own self
    await using var cmd = new NpgsqlCommand("""
        select
            sa.subject_id as id,
            coalesce(nullif(trim(up.first_name || ' ' || up.last_name), ''), u."Email") as name,
            sa.relationship as relation,
            null::text as avatar,
            0 as priority
        from public.subject_access sa
        join public.subjects s on s.id = sa.subject_id
        join public.users u on u."Id" = s.account_user_id
        left join public.user_profiles up on up.user_id = u."Id"
        where sa.user_id = @uid
          and sa.relationship <> 'self'
        order by name asc
    """, conn);

    cmd.Parameters.AddWithValue("uid", _current.UserId);

    var list = new List<DependentListItem>();
    await using var rd = await cmd.ExecuteReaderAsync(ct);
    while (await rd.ReadAsync(ct))
    {
        list.Add(new DependentListItem
        {
            Id        = rd.GetGuid(0),
            Name      = rd.GetString(1),
            Relation  = rd.GetString(2),
            Avatar    = rd.IsDBNull(3) ? null : rd.GetString(3),
            Priority  = rd.GetInt32(4),
        });
    }
    return list;
}

public async Task RemoveAsync(Guid subjectId, CancellationToken ct)
{
    // Remove only the current user's access to that subject (not the subject itself)
    await using var conn = new NpgsqlConnection(_conn);
    await conn.OpenAsync(ct);

    await using var cmd = new NpgsqlCommand("""
        delete from public.subject_access
        where user_id = @uid and subject_id = @sid
    """, conn);
    cmd.Parameters.AddWithValue("uid", _current.UserId);
    cmd.Parameters.AddWithValue("sid", subjectId);
    await cmd.ExecuteNonQueryAsync(ct);
}

    // ====== helpers ======
    private async Task<Guid> GetSelfSubjectIdAsync(CancellationToken ct)
    {
        await using var conn = new NpgsqlConnection(_conn);
        await conn.OpenAsync(ct);

        await using var cmd = new NpgsqlCommand("""
            select s.id
            from public.subjects s
            where s.account_user_id = @uid and s.type = 'self'
            limit 1
        """, conn);
        cmd.Parameters.AddWithValue("uid", _current.UserId);
        var obj = await cmd.ExecuteScalarAsync(ct);
        if (obj is Guid g) return g;
        throw new InvalidOperationException("Self subject not found for current user.");
    }

    private static string GenerateHumanCode(int len = 8)
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // skip 0/O/I/1
        Span<byte> buf = stackalloc byte[len];
        RandomNumberGenerator.Fill(buf);
        var sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) sb.Append(alphabet[buf[i] % alphabet.Length]);
        return sb.ToString();
    }

    private static byte[] RandomBytes(int len)
    {
        var data = new byte[len];
        RandomNumberGenerator.Fill(data);
        return data;
    }

    private static byte[] Sha256Bytes(string s) => SHA256.HashData(Encoding.UTF8.GetBytes(s));

private static async Task<string> ResolveSubjectDisplayNameAsync(
    NpgsqlConnection conn, Guid subjectId, CancellationToken ct)
{
    await using var cmd = new NpgsqlCommand("""
        select coalesce(trim(up.first_name || ' ' || up.last_name), u."Email") as display_name
        from public.subjects s
        join public.users u on u."Id" = s.account_user_id
        left join public.user_profiles up on up.user_id = u."Id"
        where s.id = @sid
        limit 1
    """, conn);
    cmd.Parameters.AddWithValue("sid", subjectId);
    return (string?)await cmd.ExecuteScalarAsync(ct) ?? "—";
}

}
