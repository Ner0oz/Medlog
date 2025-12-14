using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Medlog.Domain.Entities;

[Table("subject_metrics")]
public sealed class SubjectMetrics
{
    [Key]
    [Column("subject_id")]
    public Guid SubjectId { get; set; }

    [Column("height_cm")]
    public decimal? HeightCm { get; set; }

    [Column("weight_kg")]
    public decimal? WeightKg { get; set; }

    [Column("has_diabetes")]
    public bool HasDiabetes { get; set; }

    [Column("has_high_bp")]
    public bool HasHighBp { get; set; }

    [Column("updated_at")]
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}