
using System.ComponentModel.DataAnnotations;
using Medlog.Domain.Enums;

namespace Medlog.Application.Vitals.DTOs;

public sealed record CreateVitalDto(
    [Required]
    VitalType Type,
    string? Subtype, // <--- Added
    
    [Required]
    decimal? Value1,
    decimal? Value2,
    decimal? Value3,
    string? Unit,
    [Required]
    DateTime RecordedAt
);

public sealed record VitalDto(
    Guid Id,
    Guid SubjectId,
    VitalType Type,
    string? Subtype, // <--- Added
    decimal? Value1,
    decimal? Value2,
    decimal? Value3,
    string? Unit,
    DateTime RecordedAt,
    DateTime CreatedAt
);
