namespace Medlog.Domain.Entities
{
    public class Vital
    {
        public Guid Id { get; private set; }
        public Guid SubjectId { get; private set; }
        public string Type { get; private set; } = string.Empty;
        public decimal? Value1 { get; private set; }
        public decimal? Value2 { get; private set; }
        public string? Unit { get; private set; }
        public DateTime RecordedAt { get; private set; }
        public DateTime CreatedAt { get; private set; }

        public Vital(Guid subjectId, string type, decimal? value1, decimal? value2, string? unit, DateTime recordedAt)
        {
            Id = Guid.NewGuid();
            SubjectId = subjectId;
            Type = type;
            Value1 = value1;
            Value2 = value2;
            Unit = unit;
            RecordedAt = recordedAt;
            CreatedAt = DateTime.UtcNow;
        }
    }
}
