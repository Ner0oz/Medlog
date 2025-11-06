using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Medlog.Domain.Enums;

namespace Medlog.Domain.Entities;

/// <summary>
/// Represents a single vital sign reading, stored in the "vitals" table.
/// This structure is flexible to store different types of vitals.
/// </summary>
[Table("vitals")]
public class Vital
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; }

    [Column("subject_id")]
    public Guid SubjectId { get; set; } // Foreign key to the User

    [Column("type")]
    public VitalType Type { get; set; } // The "discriminator" (BloodPressure, BloodSugar)

    /// <summary>
    /// Primary value.
    /// For BloodPressure: SYS (الانقباضي)
    /// For BloodSugar: mg/dL (سكر الدم)
    /// </summary>
    [Column("value1")]
    public decimal? Value1 { get; set; }

    /// <summary>
    /// Secondary value.
    /// For BloodPressure: DIA (الانبساطي)
    /// </summary>
    [Column("value2")]
    public decimal? Value2 { get; set; }

    /// <summary>
    /// Tertiary value.
    /// For BloodPressure: Pulse (النبض)
    /// </summary>
    [Column("value3")]
    public decimal? Value3 { get; set; }

    [Column("unit")]
    public string? Unit { get; set; } // e.g., "mmHg" or "mg/dL"

    [Column("recorded_at")]
    public DateTime RecordedAt { get; set; } // When the user took the reading

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

