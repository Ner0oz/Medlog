using MediatR;
using Medlog.Application.Health.DTOs;
using Medlog.Application.Health.Queries;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Application.Health.Handlers;

public sealed class GetSubjectMetricsHandler : IRequestHandler<GetSubjectMetricsQuery, SubjectMetricsResponse?>
{
    private readonly ISubjectMetricsRepository _repo;
    private readonly ISubjectAccessService _access;
    private readonly ICurrentUser _current;

    public GetSubjectMetricsHandler(
        ISubjectMetricsRepository repo,
        ISubjectAccessService access,
        ICurrentUser current)
    {
        _repo = repo;
        _access = access;
        _current = current;
    }

    public async Task<SubjectMetricsResponse?> Handle(GetSubjectMetricsQuery req, CancellationToken ct)
    {
        if (!await _access.CanViewAsync(req.SubjectId, _current.UserId, ct))
            throw new UnauthorizedAccessException();

        var entity = await _repo.GetAsync(req.SubjectId, ct);
        if (entity is null) return null;

        return new SubjectMetricsResponse
        {
            SubjectId = entity.SubjectId,
            HeightCm  = entity.HeightCm,
            WeightKg  = entity.WeightKg,
            HasDiabetes = entity.HasDiabetes, // Mapped
            HasHighBp = entity.HasHighBp,     // Mapped
            UpdatedAt = entity.UpdatedAt
        };
    }
}
