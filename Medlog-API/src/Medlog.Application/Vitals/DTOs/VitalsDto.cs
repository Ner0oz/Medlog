namespace Medlog.Application.Vitals.DTOs
{
    public class VitalsDto
    {
        public Guid Id { get; set; }
        public Guid SubjectId { get; set; }
        public string Type { get; set; } = string.Empty;
        public decimal? Value1 { get; set; }
        public decimal? Value2 { get; set; }
        public string Unit { get; set; } = string.Empty;
        public DateTime RecordedAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
