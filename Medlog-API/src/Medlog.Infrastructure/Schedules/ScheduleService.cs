using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Schedules;

public sealed class ScheduleService
{
    private readonly MedlogDbContext _db;

    public ScheduleService(MedlogDbContext db) => _db = db;

    // =========================================================
    // SCHEDULES
    // =========================================================

    /// <summary>
    /// Create a Schedule (ruleJson is raw JSON string, e.g. {"times":["08:00","20:00"]})
    /// </summary>
    public async Task<Guid> CreateAsync(
        Guid subjectId,
        DateOnly startDate,
        DateOnly? endDate,
        string timezone,
        string ruleJson,
        CancellationToken ct)
    {
        var schedule = new Schedule
        {
            Id        = Guid.NewGuid(),
            SubjectId = subjectId,
            StartDate = startDate,
            EndDate   = endDate,
            Timezone  = timezone,
            Active    = true,
            RuleJson  = string.IsNullOrWhiteSpace(ruleJson) ? "{}" : ruleJson,
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        _db.Schedules.Add(schedule);
        await _db.SaveChangesAsync(ct);
        return schedule.Id;
    }

    public async Task<IReadOnlyList<Schedule>> GetAllAsync(CancellationToken ct)
        => await _db.Schedules
            .AsNoTracking()
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(ct);

    public async Task<Schedule?> GetByIdAsync(Guid scheduleId, CancellationToken ct)
        => await _db.Schedules.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == scheduleId, ct);

    // --------- أسمـاء توافق الكنترولر ----------
    public Task<Guid> CreateScheduleAsync(
        Guid subjectId, DateOnly startDate, DateOnly? endDate,
        string timezone, string ruleJson, CancellationToken ct)
        => CreateAsync(subjectId, startDate, endDate, timezone, ruleJson, ct);

    public Task<IReadOnlyList<Schedule>> GetSchedulesAsync(CancellationToken ct)
        => GetAllAsync(ct);

    // =========================================================
    // SCHEDULE ITEMS
    // =========================================================

    /// <summary>
    /// Create a schedule item (medication + rule) inside an existing schedule.
    /// </summary>
    public async Task<Guid> CreateScheduleItemAsync(
        Guid scheduleId,
        Guid medicationId,
        string ruleJson,
        DateOnly? startDate,
        DateOnly? endDate,
        CancellationToken ct)
    {
        var item = new ScheduleItem
        {
            Id           = Guid.NewGuid(),
            ScheduleId   = scheduleId,
            MedicationId = medicationId,
            RuleJson     = string.IsNullOrWhiteSpace(ruleJson) ? "{}" : ruleJson,
            StartDate    = startDate,
            EndDate      = endDate,
            CreatedAt    = DateTimeOffset.UtcNow,
            UpdatedAt    = DateTimeOffset.UtcNow
        };

        _db.ScheduleItems.Add(item);
        await _db.SaveChangesAsync(ct);
        return item.Id;
    }

    // =========================================================
    // DOSES (queries & updates)
    // =========================================================

    /// <summary>
    /// Return all doses for a subject in a date range (inclusive).
    /// </summary>
    public async Task<IReadOnlyList<Dose>> GetDosesAsync(
        Guid subjectId,
        DateOnly from,
        DateOnly to,
        CancellationToken ct)
    {
        var fromTs = new DateTimeOffset(from.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var toTs   = new DateTimeOffset(to.ToDateTime(TimeOnly.MaxValue), TimeSpan.Zero);

        return await _db.Doses
            .AsNoTracking()
            .Where(d => d.SubjectId == subjectId &&
                        d.PlannedAt >= fromTs &&
                        d.PlannedAt <= toTs)
            .OrderBy(d => d.PlannedAt)
            .ToListAsync(ct);
    }

    /// <summary>
    /// Backward-compat alias used by controller.
    /// </summary>
    public Task<IReadOnlyList<Dose>> GetSubjectDosesAsync(
        Guid subjectId, DateOnly from, DateOnly to, CancellationToken ct)
        => GetDosesAsync(subjectId, from, to, ct);

    /// <summary>
    /// Update dose status using raw string (e.g. "taken", "pending", "missed", "skipped").
    /// </summary>
    public async Task<bool> UpdateDoseStatusAsync(
        Guid doseId,
        string status,
        string? note,
        CancellationToken ct)
    {
        var dose = await _db.Doses.FirstOrDefaultAsync(d => d.Id == doseId, ct);
        if (dose is null) return false;

        if (!TryParseStatus(status, out var newStatus))
            return false;

        dose.Status  = newStatus;
        dose.Note    = note;
        dose.TakenAt = newStatus == DoseStatus.Taken ? DateTimeOffset.UtcNow : null;

        await _db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>
    /// Overload that accepts enum DoseStatus (controller may call this).
    /// </summary>
    public Task<bool> UpdateDoseStatusAsync(
        Guid doseId,
        DoseStatus status,
        string? note,
        CancellationToken ct)
        => UpdateDoseStatusAsync(doseId, status.ToString(), note, ct);

    // =========================================================
    // Helpers
    // =========================================================
    private static bool TryParseStatus(string input, out DoseStatus status)
    {
        if (Enum.TryParse<DoseStatus>(input, ignoreCase: true, out var parsed))
        {
            status = parsed;
            return true;
        }

        // اختصارات اختيارية
        switch (input.Trim().ToLowerInvariant())
        {
            case "pending":
            case "wait":
                status = DoseStatus.Pending; return true;
            case "taken":
            case "done":
                status = DoseStatus.Taken;   return true;
            case "missed":
            case "late":
                status = DoseStatus.Missed;  return true;
            case "skipped":
            case "skip":
                status = DoseStatus.Skipped; return true;
            default:
                status = DoseStatus.Pending;  return false;
        }
    }
}
