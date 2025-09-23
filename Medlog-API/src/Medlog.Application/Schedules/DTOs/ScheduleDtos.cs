namespace Medlog.Application.Schedules.DTOs;
using System.Text.Json;

public sealed record CreateScheduleRequest(
    Guid SubjectId,
    Guid MedicationId,
    DateOnly StartDate,
    DateOnly? EndDate,
    string Timezone,
    JsonDocument RuleJson
);

public sealed record ScheduleDto(
    Guid Id,
    Guid SubjectId,
    Guid MedicationId,
    DateOnly StartDate,
    DateOnly? EndDate,
    string Timezone,
    bool Active,
    object RuleJson
);

public sealed record DoseDto(
    Guid Id,
    Guid ScheduleId,
    Guid SubjectId,
    DateTimeOffset PlannedAt,
    string Status,
    DateTimeOffset? TakenAt,
    string? Note
);

public sealed record UpdateDoseStatusRequest(
    string Status,
    string? Note
);
