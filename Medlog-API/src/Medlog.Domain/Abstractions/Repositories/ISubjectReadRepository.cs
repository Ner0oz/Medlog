using Medlog.Domain.Abstractions.Repositories.Models;

namespace Medlog.Domain.Abstractions.Repositories;

public interface ISubjectReadRepository
{
    // who owns this subject (the “account_user_id”)
    Task<Guid?> GetOwnerUserIdAsync(Guid subjectId, CancellationToken ct);

    // the “self” subject for a user
    Task<Guid?> GetSelfSubjectIdByUserIdAsync(Guid userId, CancellationToken ct);

    // basic display block for a subject (name + avatar)
    Task<SubjectDisplay?> GetDisplayAsync(Guid subjectId, CancellationToken ct);

    // just the avatar url (via owner’s profile)
    Task<string?> GetAvatarPathBySubjectIdAsync(Guid subjectId, CancellationToken ct);

    // all subjects this caretaker (current user) can see, with relationship
    Task<IReadOnlyList<DependentRow>> ListDependentsAsync(Guid caretakerUserId, CancellationToken ct);

    Task<bool> CanEditAsync(Guid subjectId, Guid userId, CancellationToken ct);
    
}
