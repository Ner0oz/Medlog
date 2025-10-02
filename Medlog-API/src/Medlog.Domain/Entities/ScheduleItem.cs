using System;
using System.Collections.Generic;
using System.Text.Json;

namespace Medlog.Domain.Entities;

public sealed class ScheduleItem
{
    public Guid Id { get; set; }
    public Guid ScheduleId { get; set; }
    public Guid MedicationId { get; set; }

    // jsonb على جدول schedule_items
    public JsonDocument RuleJson { get; set; } = JsonDocument.Parse("{}");

    // وفق السكيما المعروضة لديك
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    // Navigation
    public Schedule?   Schedule    { get; set; }
    public Medication? Medication  { get; set; }
    public List<Dose> Doses { get; set; } = new();
}
