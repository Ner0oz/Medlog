// src/Medlog.Infrastructure/Schedules/ScheduleService.cs
using Microsoft.EntityFrameworkCore;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;

namespace Medlog.Infrastructure.Schedules;

public sealed class ScheduleService
{
    private readonly MedlogDbContext _db;

    public ScheduleService(MedlogDbContext db)
    {
        _db = db;
    }

    public async Task<Guid> CreateAsync(Guid subjectId, Guid medicationId, DateOnly start, DateOnly? end, string timezone, object rule, CancellationToken ct = default)
    {
        var sched = new Schedule
        {
            Id = Guid.NewGuid(),
            SubjectId = subjectId,
            MedicationId = medicationId,
            StartDate = start,
            EndDate = end,
            Timezone = timezone,
            Active = true,
            RuleJson = System.Text.Json.JsonSerializer.Serialize(rule),
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        _db.Schedules.Add(sched);
        await _db.SaveChangesAsync(ct);
        return sched.Id;
    }

    public async Task<IReadOnlyList<Schedule>> GetByMedicationAsync(Guid medicationId, CancellationToken ct = default)
    {
        return await _db.Schedules
            .Where(s => s.MedicationId == medicationId)
            .OrderBy(s => s.StartDate)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Dose>> GetDosesAsync(Guid subjectId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var fromTs = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var toTs   = to.ToDateTime(TimeOnly.MaxValue, DateTimeKind.Utc);

        return await _db.Doses
            .Where(d => d.SubjectId == subjectId && d.PlannedAt >= fromTs && d.PlannedAt <= toTs)
            .OrderBy(d => d.PlannedAt)
            .ToListAsync(ct);
    }

    public async Task<bool> MarkDoseStatusAsync(Guid doseId, DoseStatus status, string? note, CancellationToken ct = default)
    {
        var dose = await _db.Doses.FirstOrDefaultAsync(d => d.Id == doseId, ct)
                   ?? throw new KeyNotFoundException("Dose not found");

        dose.Status = status.ToString(); // Convert DoseStatus to string
        dose.TakenAt = status.Equals(DoseStatus.Taken) ? DateTimeOffset.UtcNow : null;
        dose.Note = note;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<Schedule?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => await _db.Schedules.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id, ct);
}
