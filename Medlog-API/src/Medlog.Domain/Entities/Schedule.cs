namespace Medlog.Domain.Entities;

public class Schedule
{
    public Guid Id { get; set; }                    // schedules.id
    public Guid SubjectId { get; set; }             // schedules.subject_id
    public Guid MedicationId { get; set; }          // schedules.medication_id
    public DateOnly StartDate { get; set; }         // schedules.start_date
    public DateOnly? EndDate { get; set; }          // schedules.end_date
    public string Timezone { get; set; } = "Asia/Riyadh";  // schedules.timezone
    public bool Active { get; set; } = true;        // schedules.active
    public string RuleJson { get; set; } = "{}";    // schedules.rule_json
    public DateTimeOffset CreatedAt { get; set; }   // schedules.created_at
    public DateTimeOffset UpdatedAt { get; set; }   // schedules.updated_at
}
