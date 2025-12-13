using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Medlog.Application.Vitals.DTOs;

namespace Medlog.Infrastructure.Vitals;

public sealed class VitalService
{
    private readonly MedlogDbContext _context;
    private readonly ICurrentUser _currentUser;
    private readonly ISubjectReadService _subjects;

    public VitalService(MedlogDbContext context, ICurrentUser currentUser, ISubjectReadService subjects)
    {
        _context = context;
        _currentUser = currentUser;
        _subjects = subjects;
    }

    // ---------- Read ----------
    public async Task<IEnumerable<VitalDto>> GetVitalsAsync(Guid? subjectId, CancellationToken ct)
    {
        var eff = await ResolveEffectiveSubjectId(subjectId, ct);
        return await _context.Vitals
            .AsNoTracking()
            .Where(v => v.SubjectId == eff)
            .OrderByDescending(v => v.RecordedAt)
            .Select(v => MapToDto(v))
            .ToListAsync(ct);
    }

    public Task<IEnumerable<VitalDto>> GetMyVitalsAsync(CancellationToken ct)
        => GetVitalsAsync(null, ct);

    // ---------- Create ----------
    public async Task<VitalDto> CreateVitalAsync(CreateVitalDto dto, Guid? subjectId, CancellationToken ct)
    {
        var eff = await ResolveEffectiveSubjectId(subjectId, ct);

        var vital = new Vital
        {
            Id = Guid.NewGuid(),
            SubjectId = eff,
            Type = dto.Type,
            Value1 = dto.Value1,
            Value2 = dto.Value2,
            Value3 = dto.Value3,
            Unit = dto.Unit,
            RecordedAt = dto.RecordedAt,
            CreatedAt = DateTime.UtcNow
        };

        _context.Vitals.Add(vital);
        await _context.SaveChangesAsync(ct);
        return MapToDto(vital);
    }

    // legacy helper:
    public Task<VitalDto> CreateVitalAsync(CreateVitalDto dto, CancellationToken ct)
        => CreateVitalAsync(dto, null, ct);

    // ---------- Single ----------
    public async Task<VitalDto?> GetVitalByIdAsync(Guid id, CancellationToken ct)
    {
        // ensure the caller has access to this vital's subject
        var vital = await _context.Vitals.AsNoTracking().FirstOrDefaultAsync(v => v.Id == id, ct);
        if (vital is null) return null;

        var userId = _currentUser.UserId;
        if (userId == Guid.Empty) throw new UnauthorizedAccessException();
        var ok = await _subjects.CanUserAccessSubjectAsync(userId, vital.SubjectId, ct);
        if (!ok) throw new UnauthorizedAccessException("You cannot access this subject.");
        return MapToDto(vital);
    }

    public async Task<bool> DeleteVitalAsync(Guid id, CancellationToken ct)
    {
        var vital = await _context.Vitals.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (vital is null) return false;

        var userId = _currentUser.UserId;
        if (userId == Guid.Empty) throw new UnauthorizedAccessException();
        var ok = await _subjects.CanUserAccessSubjectAsync(userId, vital.SubjectId, ct);
        if (!ok) throw new UnauthorizedAccessException("You cannot access this subject.");

        _context.Vitals.Remove(vital);
        await _context.SaveChangesAsync(ct);
        return true;
    }

    // ---------- Resolver ----------
    private async Task<Guid> ResolveEffectiveSubjectId(Guid? requested, CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        if (userId == Guid.Empty) throw new UnauthorizedAccessException();

        var selfId = await _subjects.GetSelfSubjectIdAsync(userId, ct);
        if (selfId == Guid.Empty) throw new InvalidOperationException("No subject found for this user.");

        if (requested is null || requested == Guid.Empty) return selfId;
        if (requested.Value == selfId) return selfId;

        var allowed = await _subjects.CanUserAccessSubjectAsync(userId, requested.Value, ct);
        if (!allowed) throw new UnauthorizedAccessException("You cannot access this subject.");
        return requested.Value;
    }

    private static VitalDto MapToDto(Vital v) => new(
        v.Id, v.SubjectId, v.Type, v.Value1, v.Value2, v.Value3, v.Unit, v.RecordedAt, v.CreatedAt
    );
}
