namespace Medlog.Domain.Entities;

public class Medication
{
    public Guid Id { get; set; }                 // maps to medications.id
    public Guid SubjectId { get; set; }          // medications.subject_id (FK -> subjects.id)
    public string Name { get; set; } = null!;    // medications.name
    public string Dosage { get; set; } = null!;  // medications.dosage
    public string? Instructions { get; set; }    // medications.instructions
    public DateTimeOffset CreatedAt { get; set; }// medications.created_at
    public DateTimeOffset UpdatedAt { get; set; }// medications.updated_at
}
