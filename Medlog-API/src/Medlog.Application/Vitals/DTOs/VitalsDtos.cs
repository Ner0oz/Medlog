using System.ComponentModel.DataAnnotations;
using Medlog.Domain.Enums;

namespace Medlog.Application.Vitals.DTOs;

// --- DTO for CREATING a new vital ---
// This is what your frontend will POST to /api/v1/vitals
public sealed record CreateVitalDto(
    
    [Required]
    VitalType Type,

    /// <summary>
    /// For BloodPressure: SYS
    /// For BloodSugar: mg/dL
    /// </summary>
    [Required]
    decimal? Value1,

    /// <summary>
    /// For BloodPressure: DIA
    /// For BloodSugar: (send null)
    /// </summary>
    decimal? Value2,

    /// <summary>
    /// For BloodPressure: Pulse
    /// For BloodSugar: (send null)
    /// </summary>
    decimal? Value3,
    
    string? Unit,

    [Required]
    DateTime RecordedAt
);


// --- DTO for PULLING data from the backend ---
// This is what the backend will send back to your frontend.
public sealed record VitalDto(
    Guid Id,
    Guid SubjectId,
    VitalType Type,
    decimal? Value1,
    decimal? Value2,
    decimal? Value3,
    string? Unit,
    DateTime RecordedAt,
    DateTime CreatedAt
);

