using MediatR;
using Medlog.Application.Health.Commands;
using Medlog.Application.Health.DTOs;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Application.Health.Handlers;

public sealed class UpsertSubjectMetricsHandler : IRequestHandler<UpsertSubjectMetricsCommand, SubjectMetricsResponse>
{
    private readonly ISubjectMetricsRepository _repo;
    private readonly ISubjectAccessService _access;
    private readonly ICurrentUser _current;

    public UpsertSubjectMetricsHandler(
        ISubjectMetricsRepository repo,
        ISubjectAccessService access,
        ICurrentUser current)
    {
        _repo = repo;
        _access = access;
        _current = current;
    }

    public async Task<SubjectMetricsResponse> Handle(UpsertSubjectMetricsCommand req, CancellationToken ct)
    {
        if (!await _access.CanEditAsync(req.SubjectId, _current.UserId, ct))
            throw new UnauthorizedAccessException();

        if (req.HeightCm is null && req.WeightKg is null)
            throw new ArgumentException("Nothing to update.");
        if (req.HeightCm is { } h && (h < 30 || h > 300))
            throw new ArgumentOutOfRangeException(nameof(req.HeightCm), "heightCm out of range (30..300).");
        if (req.WeightKg is { } w && (w < 2 || w > 500))
            throw new ArgumentOutOfRangeException(nameof(req.WeightKg), "weightKg out of range (2..500).");

        await _repo.UpsertAsync(req.SubjectId, req.HeightCm, req.WeightKg, ct);

        var entity = await _repo.GetAsync(req.SubjectId, ct) ?? throw new InvalidOperationException("Upsert failed.");
        return new SubjectMetricsResponse
        {
            SubjectId = entity.SubjectId,
            HeightCm  = entity.HeightCm,
            WeightKg  = entity.WeightKg,
            UpdatedAt = entity.UpdatedAt
        };
    }
}
