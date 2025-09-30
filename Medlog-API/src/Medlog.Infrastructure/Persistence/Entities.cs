public class Schedule
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }
    public Guid MedicationId { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string Timezone { get; set; } = "Asia/Riyadh";
    public bool Active { get; set; } = true;
    public string RuleJson { get; set; } = "{}";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class Dose
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }
    public Guid ScheduleId { get; set; }
    public DateTimeOffset PlannedAt { get; set; }
    public string Status { get; set; } = "pending"; // match DB enum values
    public DateTimeOffset? TakenAt { get; set; }
    public string? Note { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
// test
