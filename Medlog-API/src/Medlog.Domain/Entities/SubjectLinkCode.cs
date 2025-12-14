namespace Medlog.Domain.Entities;

public sealed class SubjectLinkCode
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }

    // bytea in DB
    public byte[] CodeHash { get; set; } = default!;
    public byte[] Salt { get; set; } = default!;

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }

    // NULL until max usage is reached. Mirrors `consumed_at` in DB.
    public DateTimeOffset? ConsumedAt { get; set; }

    public int UsesMax { get; set; }   // default 1
    public int UsesCount { get; set; } // default 0

    // (optional) Nav
    public Subject? Subject { get; set; }
}
