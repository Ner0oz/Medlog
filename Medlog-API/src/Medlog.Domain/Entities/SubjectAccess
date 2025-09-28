namespace Medlog.Domain.Entities;

public sealed class SubjectAccess
{
    public Guid SubjectId { get; private set; }
    public Guid UserId { get; private set; }
    public string Role { get; private set; } = "editor";
    public string Relationship { get; private set; } = "self";
    private SubjectAccess() {}
    public SubjectAccess(Guid subjectId, Guid userId, string role, string relationship)
    { SubjectId = subjectId; UserId = userId; Role = role; Relationship = relationship; }
}