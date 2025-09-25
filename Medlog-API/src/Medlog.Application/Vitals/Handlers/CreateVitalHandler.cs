using MediatR;
using Medlog.Application.Vitals.Commands;
using Medlog.Application.Vitals.DTOs;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;

namespace Medlog.Application.Vitals.Handlers
{
    public class CreateVitalHandler(IVitalRepository repo)
        : IRequestHandler<CreateVitalCommand, VitalsDto>
    {
        public async Task<VitalsDto> Handle(CreateVitalCommand request, CancellationToken ct)
        {
            var vital = new Vital(
                request.SubjectId,
                request.Type,
                request.Value1,
                request.Value2,
                request.Unit,
                request.RecordedAt
            );

            var saved = await repo.AddAsync(vital, ct);

            return new VitalsDto
            {
                Id = saved.Id,
                SubjectId = saved.SubjectId,
                Type = saved.Type,
                Value1 = saved.Value1,
                Value2 = saved.Value2,
                Unit = saved.Unit,
                RecordedAt = saved.RecordedAt,
                CreatedAt = saved.CreatedAt
            };
        }
    }
}
