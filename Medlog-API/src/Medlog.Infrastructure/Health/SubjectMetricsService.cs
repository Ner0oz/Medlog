using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Entities;

namespace Medlog.Infrastructure.Health;

public sealed class SubjectMetricsService : ISubjectMetricsService // <- interface lives in Domain.Abstractions.Services
{
    private readonly ISubjectMetricsRepository _repo;
    private readonly ISubjectAccessService _access;
    private readonly ICurrentUser _current; // <- your Program.cs registration

    public SubjectMetricsService(
        ISubjectMetricsRepository repo,
        ISubjectAccessService access,
        ICurrentUser current)
    {
        _repo = repo;
        _access = access;
        _current = current;
    }

    public async Task<SubjectMetrics?> GetAsync(Guid subjectId, CancellationToken ct)
    {
        if (!await _access.CanViewAsync(subjectId, _current.UserId, ct))
            throw new UnauthorizedAccessException();

        return await _repo.GetAsync(subjectId, ct);
    }

    public async Task<SubjectMetrics> UpsertAsync(Guid subjectId, decimal? heightCm, decimal? weightKg, CancellationToken ct)
    {
        if (!await _access.CanEditAsync(subjectId, _current.UserId, ct))
            throw new UnauthorizedAccessException();

        if (heightCm is null && weightKg is null)
            throw new ArgumentException("Nothing to update.");
        if (heightCm is { } h && (h < 30 || h > 300))
            throw new ArgumentOutOfRangeException(nameof(heightCm), "heightCm out of range (30..300).");
        if (weightKg is { } w && (w < 2 || w > 500))
            throw new ArgumentOutOfRangeException(nameof(weightKg), "weightKg out of range (2..500).");

        await _repo.UpsertAsync(subjectId, heightCm, weightKg, ct);

        var res = await _repo.GetAsync(subjectId, ct)
                  ?? throw new InvalidOperationException("Upsert failed");

        return res;
    }
}
