using System;
using System.Collections.Generic;

namespace Medlog.Domain.Entities;

public sealed class Medication
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }
    public string Name { get; set; } = default!;
    public string Dosage { get; set; } = default!;
    public string? Instructions { get; set; }

    /// <summary>The doctor's name when it was prescribed at a Mawid visit.</summary>
    public string? PrescribedBy { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<ScheduleItem> ScheduleItems { get; set; } = new();
}
