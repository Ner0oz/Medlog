using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Security;

public sealed class SubjectAccessService : ISubjectAccessService
{
    private readonly MedlogDbContext _db;
    public SubjectAccessService(MedlogDbContext db) => _db = db;

    public Task<bool> CanViewAsync(Guid subjectId, Guid userId, CancellationToken ct) =>
        _db.SubjectAccess.AnyAsync(sa => sa.SubjectId == subjectId && sa.UserId == userId, ct);

    public Task<bool> CanEditAsync(Guid subjectId, Guid userId, CancellationToken ct) =>
        _db.SubjectAccess.AnyAsync(sa =>
            sa.SubjectId == subjectId && sa.UserId == userId &&
            (sa.Role == "editor" || sa.Role == "owner"), ct);
}
