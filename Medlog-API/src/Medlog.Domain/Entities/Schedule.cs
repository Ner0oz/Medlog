using System.Text.Json;

namespace Medlog.Domain.Entities;
public sealed class Schedule
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }
    public Guid MedicationId { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string Timezone { get; set; } = "UTC";
    public bool Active { get; set; } = true;

    // بدلاً من string
    public JsonDocument RuleJson { get; set; } = JsonDocument.Parse("{}");

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
