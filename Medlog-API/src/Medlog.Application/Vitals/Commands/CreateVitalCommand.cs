using MediatR;
using Medlog.Application.Vitals.DTOs;

namespace Medlog.Application.Vitals.Commands
{
    public class CreateVitalCommand : IRequest<VitalsDto>
    {
        public Guid SubjectId { get; set; }
        public string Type { get; set; } = string.Empty;
        public decimal? Value1 { get; set; }
        public decimal? Value2 { get; set; }
        public string Unit { get; set; } = string.Empty;
        public DateTime RecordedAt { get; set; }
    }
}
