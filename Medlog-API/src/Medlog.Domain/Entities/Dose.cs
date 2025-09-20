namespace Medlog.Domain.Entities;

public enum DoseStatus
{
    Pending,
    Taken,
    Skipped,
    Snoozed
}

public class Dose
{
    public Guid Id { get; set; }                    // doses.id
    public Guid SubjectId { get; set; }             // doses.subject_id
    public Guid ScheduleId { get; set; }            // doses.schedule_id
    public DateTimeOffset PlannedAt { get; set; }   // doses.planned_at
    public DoseStatus Status { get; set; } = DoseStatus.Pending; // doses.status (Postgres enum dose_status)
    public DateTimeOffset? TakenAt { get; set; }    // doses.taken_at
    public string? Note { get; set; }               // doses.note
    public DateTimeOffset CreatedAt { get; set; }   // doses.created_at
}
