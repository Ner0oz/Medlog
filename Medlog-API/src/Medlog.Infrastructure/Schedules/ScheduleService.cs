// src/Medlog.Infrastructure/Schedules/ScheduleService.cs
using Microsoft.EntityFrameworkCore;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using System.Text.Json;

namespace Medlog.Infrastructure.Schedules;

public sealed class ScheduleService
{
    private readonly MedlogDbContext _db;
    public ScheduleService(MedlogDbContext db) => _db = db;

    public async Task<Guid> CreateAsync(
        Guid subjectId,
        Guid medicationId,
        DateOnly start,
        DateOnly? end,
        string timezone,
        JsonDocument? rule,                     // نستقبل JSON كـ JsonDocument (ممكن null)
        CancellationToken ct = default)
    {
        // مهم: نخزّن الـ JSON كنص لأن الخاصية RuleJson في الكيان string
        string ruleAsText = rule is not null
            ? rule.RootElement.GetRawText()     // JsonDocument -> string
            : "{}";

        var sched = new Schedule
        {
            Id           = Guid.NewGuid(),
            SubjectId    = subjectId,
            MedicationId = medicationId,
            StartDate    = start,
            EndDate      = end,
            Timezone     = timezone,
            Active       = true,
            RuleJson     = ruleAsText,           // <-- نخزّن كنص
            CreatedAt    = DateTime.UtcNow,
            UpdatedAt    = DateTime.UtcNow
        };

        _db.Schedules.Add(sched);
        await _db.SaveChangesAsync(ct);
        return sched.Id;
    }

    public async Task<IReadOnlyList<Schedule>> GetAllAsync(CancellationToken ct = default)
        => await _db.Schedules
            .AsNoTracking()
            .OrderBy(s => s.StartDate)
            .ToListAsync(ct);

    public async Task<Schedule?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => await _db.Schedules
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == id, ct);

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
        var dose = await _db.Doses.FirstOrDefaultAsync(d => d.Id == doseId, ct);
        if (dose is null) return false;

        // الخاصية Status في الجدول نصّية -> نخزّن اسم الحالة
        dose.Status = status.ToString();
        dose.TakenAt = status == DoseStatus.Taken ? DateTimeOffset.UtcNow : null;
        dose.Note = note;

        await _db.SaveChangesAsync(ct);
        return true;
    }
}
