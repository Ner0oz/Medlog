using System.Text;
using System.Globalization;
using System.Text.RegularExpressions;
using Medlog.Domain.Abstractions.Security;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Infrastructure.Dependents;

// ADO/Npgsql implementation mirroring your InteractionService pattern
public sealed class DependentsService : IDependentsService
{
    private readonly string _connString;
    private readonly ICurrentUser _current;
    private readonly IPasswordHasher _hasher;

    public DependentsService(MedlogDbContext db, ICurrentUser current, IPasswordHasher hasher)
    {
        _connString = db.Database.GetConnectionString()
            ?? throw new Exception("No DB connection string configured.");
        _current = current;
        _hasher = hasher;
    }

    private static readonly HashSet<string> AllowedRelations = new(StringComparer.OrdinalIgnoreCase)
    {
        "self","father","mother","son","daughter","spouse",
        "brother","sister","grandfather","grandmother","guardian","other"
    };

    public async Task<LinkDependentResult> LinkAsync(string email, string code, string relation, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(email))  throw new ArgumentException("Email is required.");
        if (string.IsNullOrWhiteSpace(code))   throw new ArgumentException("Code is required.");
        if (string.IsNullOrWhiteSpace(relation)) throw new ArgumentException("Relation is required.");

        var relationNorm = relation.Trim().ToLowerInvariant();
        if (!AllowedRelations.Contains(relationNorm))
            throw new ArgumentException("Invalid relation.");

        var caregiverId = _current.UserId;
        var emailNorm = email.Trim().ToLowerInvariant();

        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        // 1) Find dependent user by email
        Guid depUserId;
        string depEmail;
        await using (var cmd = new NpgsqlCommand("""
            select u."Id", u."Email"
            from public."users" u
            where lower(u."Email") = @e
            limit 1
        """, conn))
        {
            cmd.Parameters.AddWithValue("e", emailNorm);
            await using var rd = await cmd.ExecuteReaderAsync(ct);
            if (!await rd.ReadAsync(ct))
                throw new InvalidOperationException("User not found.");
            depUserId = rd.GetGuid(0);
            depEmail = rd.GetString(1);
        }

        // 2) Find their subject (self)
        Guid depSubjectId;
        await using (var cmd = new NpgsqlCommand("""
            select s.id
            from public.subjects s
            where s.account_user_id = @uid
            limit 1
        """, conn))
        {
            cmd.Parameters.AddWithValue("uid", depUserId);
            var r = await cmd.ExecuteScalarAsync(ct);
            if (r is null) throw new InvalidOperationException("Subject not found.");
            depSubjectId = (Guid)r;
        }

        // 3) Fetch a valid link code row (email match or wildcard "*")
        Guid codeId;
        string codeHash;
        await using (var cmd = new NpgsqlCommand("""
            select id, code_hash
            from public.subject_link_codes
            where subject_id = @sid
              and used_at is null
              and expires_at > now()
              and (email_norm = '*' or email_norm = @e)
            order by created_at desc
            limit 1
        """, conn))
        {
            cmd.Parameters.AddWithValue("sid", depSubjectId);
            cmd.Parameters.AddWithValue("e", emailNorm);
            await using var rd = await cmd.ExecuteReaderAsync(ct);
            if (!await rd.ReadAsync(ct))
                throw new InvalidOperationException("Invalid or expired code.");
            codeId = rd.GetGuid(0);
            codeHash = rd.GetString(1);
        }

        // 4) Verify code hash (use same hasher as Auth)
        if (!_hasher.Verify(code, codeHash))
            throw new InvalidOperationException("Invalid or expired code.");

        // 5) Upsert subject_access (user_id, subject_id) -> role/relationship
        await using (var cmd = new NpgsqlCommand("""
            insert into public.subject_access (user_id, subject_id, role, relationship)
            values (@uid, @sid, 'editor', @rel)
            on conflict (user_id, subject_id)
            do update set role = excluded.role, relationship = excluded.relationship
        """, conn))
        {
            cmd.Parameters.AddWithValue("uid", caregiverId);
            cmd.Parameters.AddWithValue("sid", depSubjectId);
            cmd.Parameters.AddWithValue("rel", relationNorm);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        // 6) Mark code as used
        await using (var cmd = new NpgsqlCommand("""
            update public.subject_link_codes
               set used_at = now()
             where id = @id
        """, conn))
        {
            cmd.Parameters.AddWithValue("id", codeId);
            await cmd.ExecuteNonQueryAsync(ct);
        }

        // 7) Compose display name from user_profiles (fallback to email local-part)
        string displayName;
        await using (var cmd = new NpgsqlCommand("""
            select coalesce(nullif(trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,'')), ''), '')
            from public.user_profiles p
            where p.user_id = @uid
            limit 1
        """, conn))
        {
            cmd.Parameters.AddWithValue("uid", depUserId);
            var r = await cmd.ExecuteScalarAsync(ct);
            var name = (r as string) ?? string.Empty;
            if (string.IsNullOrWhiteSpace(name))
                name = depEmail.Split('@')[0];
            displayName = name;
        }

        return new LinkDependentResult
        {
            SubjectId = depSubjectId,
            Name = displayName,
            Relation = relationNorm,
            Avatar = null
        };
    }

    public async Task<IReadOnlyList<DependentListItem>> ListAsync(CancellationToken ct)
    {
        var uid = _current.UserId;
        var items = new List<DependentListItem>(8);

        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        await using var cmd = new NpgsqlCommand("""
            select sa.subject_id,
                   sa.relationship,
                   coalesce(nullif(trim(coalesce(p.first_name,'') || ' ' || coalesce(p.last_name,'')), ''), split_part(u."Email",'@',1)) as display_name
            from public.subject_access sa
            join public.subjects s on s.id = sa.subject_id
            join public."users" u on u."Id" = s.account_user_id
            left join public.user_profiles p on p.user_id = u."Id"
            where sa.user_id = @uid
              and sa.relationship <> 'self'
            order by display_name asc
        """, conn);

        cmd.Parameters.AddWithValue("uid", uid);
        await using var rd = await cmd.ExecuteReaderAsync(ct);
        while (await rd.ReadAsync(ct))
        {
            items.Add(new DependentListItem
            {
                Id = rd.GetGuid(0),
                Relation = rd.GetString(1),
                Name = rd.GetString(2),
                Avatar = null,
                Priority = 0
            });
        }

        return items;
    }

    public async Task RemoveAsync(Guid subjectId, CancellationToken ct)
    {
        var uid = _current.UserId;

        await using var conn = new NpgsqlConnection(_connString);
        await conn.OpenAsync(ct);

        // Prevent removing 'self'
        await using (var checkCmd = new NpgsqlCommand("""
            select relationship
            from public.subject_access
            where user_id = @uid and subject_id = @sid
            limit 1
        """, conn))
        {
            checkCmd.Parameters.AddWithValue("uid", uid);
            checkCmd.Parameters.AddWithValue("sid", subjectId);
            var rel = (string?)await checkCmd.ExecuteScalarAsync(ct);
            if (rel is null) throw new KeyNotFoundException("Access not found.");
            if (rel == "self") throw new InvalidOperationException("Cannot remove self.");
        }

        await using (var delCmd = new NpgsqlCommand("""
            delete from public.subject_access
            where user_id = @uid and subject_id = @sid
        """, conn))
        {
            delCmd.Parameters.AddWithValue("uid", uid);
            delCmd.Parameters.AddWithValue("sid", subjectId);
            await delCmd.ExecuteNonQueryAsync(ct);
        }
    }
}
