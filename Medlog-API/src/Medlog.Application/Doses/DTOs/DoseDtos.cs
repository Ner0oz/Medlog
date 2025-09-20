namespace Medlog.Application.Doses.DTOs;

public record DoseDto(
    Guid Id,
    Guid SubjectId,
    Guid ScheduleId,
    DateTimeOffset PlannedAt,
    string Status,
    DateTimeOffset? TakenAt,
    string? Note
);

public record UpdateDoseStatusRequest(
    string Status,                 // taken | skipped | snoozed
    string? Note,
    int? SnoozeMinutes = null,     // used when Status = "snoozed"
    DateTimeOffset? TakenAt = null // optional explicit taken time
);
