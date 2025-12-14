namespace Medlog.Domain.Entities;

public sealed class SubjectAccess
{
    // EF needs a parameterless ctor
    private SubjectAccess() { }

    public SubjectAccess(Guid userId, Guid subjectId, string role, string relationship)
    {
        UserId = userId;
        SubjectId = subjectId;
        Role = role ?? throw new ArgumentNullException(nameof(role));
        Relationship = relationship ?? throw new ArgumentNullException(nameof(relationship));
    }

    public Guid UserId { get; private set; }
    public Guid SubjectId { get; private set; }
    public string Role { get; private set; } = default!;
    public string Relationship { get; private set; } = default!;

    public void UpdateAccess(string role, string relationship)
    {
        Role = role ?? throw new ArgumentNullException(nameof(role));
        Relationship = relationship ?? throw new ArgumentNullException(nameof(relationship));
    }
}
