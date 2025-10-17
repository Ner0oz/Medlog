namespace Medlog.Application.Health.DTOs;

public sealed class UpsertSubjectMetricsDto
{
    public decimal? HeightCm { get; init; }  // optional
    public decimal? WeightKg { get; init; }  // optional
}
