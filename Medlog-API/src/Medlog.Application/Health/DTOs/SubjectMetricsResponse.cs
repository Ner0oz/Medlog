namespace Medlog.Application.Health.DTOs;

public sealed class SubjectMetricsResponse
{
    public Guid SubjectId { get; init; }
    public decimal? HeightCm { get; init; }
    public decimal? WeightKg { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
