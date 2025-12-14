using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Repositories.Models;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Repositories;

public sealed class SubjectReadRepository : ISubjectReadRepository
{
    private readonly MedlogDbContext _db;
    public SubjectReadRepository(MedlogDbContext db) => _db = db;

    public async Task<bool> CanEditAsync(Guid subjectId, Guid userId, CancellationToken ct)
            => await _db.SubjectAccess
                .AsNoTracking()
                .AnyAsync(a => a.SubjectId == subjectId && a.UserId == userId && (a.Role == "editor" || a.Role == "owner"), ct);
            
    public async Task<Guid?> GetOwnerUserIdAsync(Guid subjectId, CancellationToken ct)
        => await _db.Subjects
            .Where(s => s.Id == subjectId)
            .Select(s => (Guid?)s.AccountUserId)
            .FirstOrDefaultAsync(ct);

    public async Task<Guid?> GetSelfSubjectIdByUserIdAsync(Guid userId, CancellationToken ct)
        => await _db.Subjects
            .Where(s => s.AccountUserId == userId && s.Type == "self")
            .Select(s => (Guid?)s.Id)
            .FirstOrDefaultAsync(ct);

    public async Task<SubjectDisplay?> GetDisplayAsync(Guid subjectId, CancellationToken ct)
        => await _db.Subjects
            .Where(s => s.Id == subjectId)
            .Select(s => new SubjectDisplay(
                s.Id,
                // prefer profile name, else email
                (from u in _db.Users
                 where u.Id == s.AccountUserId
                 join up in _db.UserProfiles on u.Id equals up.UserId into upj
                 from up in upj.DefaultIfEmpty()
                 select (string?)(
                     (up.FirstName + " " + up.LastName).Trim() != string.Empty
                        ? (up.FirstName + " " + up.LastName).Trim()
                        : u.Email
                 )).FirstOrDefault() ?? "—",
                (from up in _db.UserProfiles
                 where up.UserId == s.AccountUserId
                 select up.AvatarUrl).FirstOrDefault()
            ))
            .FirstOrDefaultAsync(ct);

    public async Task<string?> GetAvatarPathBySubjectIdAsync(Guid subjectId, CancellationToken ct)
        => await _db.Subjects
            .Where(s => s.Id == subjectId)
            .Join(_db.UserProfiles, s => s.AccountUserId, up => up.UserId, (s, up) => up.AvatarUrl)
            .FirstOrDefaultAsync(ct);

    public async Task<IReadOnlyList<DependentRow>> ListDependentsAsync(Guid caretakerUserId, CancellationToken ct)
        => await _db.SubjectAccess
            .AsNoTracking()
            .Where(sa => sa.UserId == caretakerUserId && sa.Relationship != "self")
            .Join(_db.Subjects, sa => sa.SubjectId, s => s.Id, (sa, s) => new { sa, s })
            .Join(_db.Users, x => x.s.AccountUserId, u => u.Id, (x, u) => new { x.sa, x.s, u })
            .GroupJoin(_db.UserProfiles, x => x.u.Id, up => up.UserId, (x, upj) => new { x.sa, x.s, x.u, up = upj.FirstOrDefault() })
            .Select(x => new DependentRow(
                x.s.Id,
                ((x.up != null && ((x.up.FirstName ?? "") + " " + (x.up.LastName ?? "")).Trim() != string.Empty)
                    ? ((x.up.FirstName ?? "") + " " + (x.up.LastName ?? "")).Trim()
                    : x.u.Email)!,
                x.sa.Relationship,  // canonical in DB
                x.up!.AvatarUrl,
                0 // priority (extend later if you add a column)
            ))
            .ToListAsync(ct);
}
