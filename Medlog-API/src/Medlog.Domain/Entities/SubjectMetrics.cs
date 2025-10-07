namespace Medlog.Domain.Entities;

public sealed class SubjectMetrics
{
    public Guid SubjectId { get; set; }
    public decimal? HeightCm { get; set; }
    public decimal? WeightKg { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
