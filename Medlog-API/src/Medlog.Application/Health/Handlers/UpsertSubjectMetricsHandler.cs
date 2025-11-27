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
        if (req.HeightCm is { } h && (h < 30 || h > 300))
            throw new ArgumentOutOfRangeException(nameof(req.HeightCm), "heightCm out of range (30..300).");
        if (req.WeightKg is { } w && (w < 2 || w > 500))
            throw new ArgumentOutOfRangeException(nameof(req.WeightKg), "weightKg out of range (2..500).");    
        var entity = await _repo.GetAsync(req.SubjectId, ct);
        if (entity == null)
        {
            // Create new
            entity = new Domain.Entities.SubjectMetrics 
            { 
                SubjectId = req.SubjectId,
                HeightCm = req.HeightCm,
                WeightKg = req.WeightKg,
                HasDiabetes = req.HasDiabetes ?? false,
                HasHighBp = req.HasHighBp ?? false,
                UpdatedAt = DateTimeOffset.UtcNow
            };
            await _repo.AddAsync(entity, ct); 
        }
        else
        {
            // Update existing
            if (req.HeightCm.HasValue) entity.HeightCm = req.HeightCm.Value;
            if (req.WeightKg.HasValue) entity.WeightKg = req.WeightKg.Value;
            if (req.HasDiabetes.HasValue) entity.HasDiabetes = req.HasDiabetes.Value;
            if (req.HasHighBp.HasValue) entity.HasHighBp = req.HasHighBp.Value;
            entity.UpdatedAt = DateTimeOffset.UtcNow;
            await _repo.UpdateAsync(entity, ct);
        }

        return new SubjectMetricsResponse
        {
            SubjectId = entity.SubjectId,
            HeightCm  = entity.HeightCm,
            WeightKg  = entity.WeightKg,
            HasDiabetes = entity.HasDiabetes,
            HasHighBp = entity.HasHighBp,
            UpdatedAt = entity.UpdatedAt
        };
    }
}