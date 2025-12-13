
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Medlog.Domain.Enums;

namespace Medlog.Domain.Entities;

[Table("vitals")]
public class Vital
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; }

    [Column("subject_id")]
    public Guid SubjectId { get; set; }

    [Column("type")]
    public VitalType Type { get; set; }

    // --- NEW FIELD ---
    [Column("subtype")]
    public string? Subtype { get; set; }

    [Column("value1")]
    public decimal? Value1 { get; set; }

    [Column("value2")]
    public decimal? Value2 { get; set; }

    [Column("value3")]
    public decimal? Value3 { get; set; }

    [Column("unit")]
    public string? Unit { get; set; }

    [Column("recorded_at")]
    public DateTime RecordedAt { get; set; }

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
