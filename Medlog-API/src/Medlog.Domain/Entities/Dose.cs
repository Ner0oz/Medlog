using System;

namespace Medlog.Domain.Entities;

public sealed class Dose
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }

    // FK to schedule_items
    public Guid ScheduleItemId { get; set; }

    public DateTimeOffset PlannedAt { get; set; }

    public DoseStatus Status { get; set; } = DoseStatus.Pending;
    public DateTimeOffset? TakenAt { get; set; }
    public string? Note { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    // Navigation
    public ScheduleItem? ScheduleItem { get; set; }
}
