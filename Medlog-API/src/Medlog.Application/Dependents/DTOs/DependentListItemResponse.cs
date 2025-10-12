namespace Medlog.Application.Dependents.DTOs;

public sealed class DependentListItemResponse
{
    public Guid Id { get; init; }
    public string Name { get; init; } = default!;
    public string Relation { get; init; } = default!;
    public string? Avatar { get; init; }
    public int Priority { get; init; }
}
