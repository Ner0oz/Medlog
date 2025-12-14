using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

public sealed class SubjectReadService : ISubjectReadService
{
    private readonly MedlogDbContext _db;
    public SubjectReadService(MedlogDbContext db) => _db = db;

    public async Task<Guid> GetSelfSubjectIdAsync(Guid userId, CancellationToken ct)
    {
        return await _db.Subjects
            .AsNoTracking()
            .Where(s => s.AccountUserId == userId && s.Type == "self")
            .Select(s => s.Id)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<bool> CanUserAccessSubjectAsync(Guid userId, Guid subjectId, CancellationToken ct)
    {
        // Access if there is an ACL row OR (edge case) this subject is user's 'self'
        var hasAcl = await _db.SubjectAccess
            .AsNoTracking()
            .AnyAsync(a => a.UserId == userId && a.SubjectId == subjectId, ct);

        if (hasAcl) return true;

        // fallback: subject is the 'self' created for this user (should also have ACL, but be safe)
        var isSelf = await _db.Subjects
            .AsNoTracking()
            .AnyAsync(s => s.Id == subjectId && s.AccountUserId == userId && s.Type == "self", ct);

        return isSelf;
    }

    public async Task<IReadOnlyList<Guid>> GetAccessibleSubjectIdsAsync(Guid userId, CancellationToken ct)
    {
        // all subjects the user can see: via ACL + their self subject
        var aclIds = await _db.SubjectAccess
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .Select(a => a.SubjectId)
            .ToListAsync(ct);

        var selfId = await GetSelfSubjectIdAsync(userId, ct);
        if (selfId != Guid.Empty && !aclIds.Contains(selfId))
            aclIds.Add(selfId);

        return aclIds;
    }
}
