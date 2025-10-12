namespace Medlog.Domain.Entities;

public sealed class SubjectLinkCode
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }
    public string EmailNorm { get; set; } = default!; // normalized caregiver email or "*" to allow any
    public string CodeHash { get; set; } = default!;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
}
