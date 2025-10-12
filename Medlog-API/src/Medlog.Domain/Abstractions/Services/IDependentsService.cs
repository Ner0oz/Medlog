namespace Medlog.Domain.Abstractions.Services;

public interface IDependentsService
{
    Task<LinkDependentResult> LinkAsync(string email, string code, string relation, CancellationToken ct);
    Task<IReadOnlyList<DependentListItem>> ListAsync(CancellationToken ct);
    Task RemoveAsync(Guid subjectId, CancellationToken ct);
}

public sealed class LinkDependentResult
{
    public Guid SubjectId { get; init; }
    public string Name { get; init; } = default!;
    public string Relation { get; init; } = default!;
    public string? Avatar { get; init; }
}

public sealed class DependentListItem
{
    public Guid Id { get; init; }           // subjectId
    public string Name { get; init; } = default!;
    public string Relation { get; init; } = default!;
    public string? Avatar { get; init; }
    public int Priority { get; init; }      // 0 for now (extend later)
}
