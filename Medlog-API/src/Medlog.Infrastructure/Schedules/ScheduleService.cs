// src/Medlog.Infrastructure/Schedules/ScheduleService.cs
using System.Globalization;
using System.Text.Json;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Schedules;

public sealed class ScheduleService
{
    private readonly MedlogDbContext _db;

    public ScheduleService(MedlogDbContext db) => _db = db;

    // ------------------------------------------------------------
    // 1) إنشاء Schedule فقط
    // ------------------------------------------------------------
    public async Task<Guid> CreateScheduleAsync(
        Guid subjectId,
        DateOnly startDate,
        DateOnly? endDate,
        string timezone,
        JsonDocument ruleJson,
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
            RuleJson  = ruleJson,
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        _db.Schedules.Add(schedule);
        await _db.SaveChangesAsync(ct);
        return schedule.Id;
    }

    // ------------------------------------------------------------
    // 2) إضافة ScheduleItem مرتبط بـ Medication
    //    ملاحظة: بإمكانك تمرير start/end على مستوى الـ item إذا كانت موجودة بالسكيما.
    // ------------------------------------------------------------
    public async Task<Guid> AddScheduleItemAsync(
        Guid scheduleId,
        Guid medicationId,
        JsonDocument ruleJson,
        DateOnly? itemStartDate,
        DateOnly? itemEndDate,
        CancellationToken ct)
    {
        // تحقُّق وجود schedule/medication (اختياري لكنه مفيد)
        var exists = await _db.Schedules.AnyAsync(s => s.Id == scheduleId, ct)
                  && await _db.Medications.AnyAsync(m => m.Id == medicationId, ct);
        if (!exists)
            throw new InvalidOperationException("Schedule or Medication not found.");

        var item = new ScheduleItem
        {
            Id           = Guid.NewGuid(),
            ScheduleId   = scheduleId,
            MedicationId = medicationId,
            RuleJson     = ruleJson,
            StartDate    = itemStartDate,
            EndDate      = itemEndDate,
            CreatedAt    = DateTimeOffset.UtcNow,
            UpdatedAt    = DateTimeOffset.UtcNow
        };

        _db.ScheduleItems.Add(item);
        await _db.SaveChangesAsync(ct);
        return item.Id;
    }

    // ------------------------------------------------------------
    // 3) توليد Doses لعنصر جدول ليوم معيّن من rule_json: { "times": ["08:00","20:00"] }
    //    يولّد جرعات بحالة Pending.
    // ------------------------------------------------------------
    public async Task<int> GenerateDosesForItemOnDateAsync(
        Guid scheduleItemId,
        DateOnly day,
        Guid subjectId,
        CancellationToken ct)
    {
        // اجلب الـ item لتقرأ الـ rule_json
        var item = await _db.ScheduleItems
            .AsNoTracking()
            .Where(i => i.Id == scheduleItemId)
            .Select(i => new { i.Id, i.RuleJson })
            .FirstOrDefaultAsync(ct);

        if (item is null) throw new InvalidOperationException("ScheduleItem not found.");

        var times = ParseTimes(item.RuleJson); // List<TimeSpan>

        // حوّل DateOnly + TimeSpan إلى DateTimeOffset (UTC)
        // (المنطقة الزمنية Timezone تُحترم إن رغبت لاحقاً بتحويلها عبر TimeZoneInfo)
        var created = new List<Dose>();
        foreach (var t in times)
        {
            var dateTime = day.ToDateTime(TimeOnly.FromTimeSpan(t), DateTimeKind.Utc);
            var planned  = new DateTimeOffset(dateTime, TimeSpan.Zero);

            created.Add(new Dose
            {
                Id             = Guid.NewGuid(),
                SubjectId      = subjectId,
                ScheduleItemId = scheduleItemId,
                PlannedAt      = planned,
                Status         = DoseStatus.Pending,
                CreatedAt      = DateTimeOffset.UtcNow
            });
        }

        if (created.Count > 0)
        {
            _db.Doses.AddRange(created);
            return await _db.SaveChangesAsync(ct);
        }

        return 0;
    }

    // ------------------------------------------------------------
    // 4) جلب الجرعات لفترة
    // ------------------------------------------------------------
    public async Task<IReadOnlyList<Dose>> GetDosesAsync(
        Guid subjectId,
        DateOnly from,
        DateOnly to,
        CancellationToken ct)
    {
        var fromDt = new DateTimeOffset(from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc), TimeSpan.Zero);
        var toDt   = new DateTimeOffset(to.ToDateTime(TimeOnly.MaxValue, DateTimeKind.Utc),   TimeSpan.Zero);

        var list = await _db.Doses
            .AsNoTracking()
            .Where(d => d.SubjectId == subjectId &&
                        d.PlannedAt >= fromDt &&
                        d.PlannedAt <= toDt)
            .OrderBy(d => d.PlannedAt)
            .ToListAsync(ct);

        return list;
    }

    // ------------------------------------------------------------
    // 5) تحديث حالة الجرعة
    // ------------------------------------------------------------
    public async Task<bool> MarkDoseStatusAsync(
        Guid doseId,
        DoseStatus status,
        string? note,
        CancellationToken ct)
    {
        var dose = await _db.Doses.FirstOrDefaultAsync(d => d.Id == doseId, ct);
        if (dose is null) return false;

        dose.Status  = status;
        dose.Note    = note;
        dose.TakenAt = status == DoseStatus.Taken ? DateTimeOffset.UtcNow : null;

        await _db.SaveChangesAsync(ct);
        return true;
    }

    // ------------------------------------------------------------
    // 6) جلب كل الجداول
    // ------------------------------------------------------------
    public async Task<IReadOnlyList<Schedule>> GetAllSchedulesAsync(CancellationToken ct)
        => await _db.Schedules
            .AsNoTracking()
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(ct);

    // ------------------------------------------------------------
    // Helper: قراءة قائمة الأوقات من rule_json
    // يتوقّع: { "times": ["08:00","20:00"] }
    // ------------------------------------------------------------
    private static List<TimeSpan> ParseTimes(JsonDocument? ruleJson)
    {
        var result = new List<TimeSpan>();
        if (ruleJson is null) return result;

        if (ruleJson.RootElement.TryGetProperty("times", out var timesProp)
            && timesProp.ValueKind == JsonValueKind.Array)
        {
            foreach (var el in timesProp.EnumerateArray())
            {
                if (el.ValueKind == JsonValueKind.String)
                {
                    var s = el.GetString();
                    if (string.IsNullOrWhiteSpace(s)) continue;

                    if (TimeSpan.TryParseExact(
                            s,
                            new[] { @"hh\:mm", @"h\:mm" },
                            CultureInfo.InvariantCulture,
                            out var ts))
                    {
                        result.Add(ts);
                    }
                }
            }
        }

        return result;
    }
}
