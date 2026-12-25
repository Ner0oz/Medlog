// src/Medlog.Infrastructure/Schedules/ScheduleService.cs
using System.Globalization;
using System.Text.Json;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Schedules;

public sealed class ScheduleService
{
    /// <summary>The longest course that can be planned.</summary>
    public const int MaximumDays = 90;

    private readonly MedlogDbContext _db;
    public ScheduleService(MedlogDbContext db) => _db = db;

    // =========================================================
    // SCHEDULES
    // =========================================================

    /// <summary>إنشاء Schedule (ruleJson نص JSON خام).</summary>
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

    /// <summary>Only the schedules of people this user can see.</summary>
    public async Task<IReadOnlyList<Schedule>> GetSchedulesAsync(Guid userId, CancellationToken ct)
        => await _db.Schedules.AsNoTracking()
            .Where(s => _db.SubjectAccess.Any(a => a.UserId == userId && a.SubjectId == s.SubjectId))
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(ct);

    public async Task<Schedule?> GetByIdAsync(Guid scheduleId, CancellationToken ct)
        => await _db.Schedules.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == scheduleId, ct);

    // أسماء متوافقة مع الكنترولر
    public Task<Guid> CreateScheduleAsync(
        Guid subjectId, DateOnly startDate, DateOnly? endDate,
        string timezone, string ruleJson, CancellationToken ct)
        => CreateAsync(subjectId, startDate, endDate, timezone, ruleJson, ct);

    public async Task<Guid?> GetDoseSubjectIdAsync(Guid doseId, CancellationToken ct)
        => await _db.Doses
            .Where(d => d.Id == doseId)
            .Select(d => (Guid?)d.SubjectId)
            .FirstOrDefaultAsync(ct);

    /// <summary>The person who owns both the schedule and the medication, or null if they differ or are missing.</summary>
    public async Task<Guid?> GetSharedSubjectIdAsync(Guid scheduleId, Guid medicationId, CancellationToken ct)
        => await _db.Schedules
            .Where(s => s.Id == scheduleId &&
                        _db.Medications.Any(m => m.Id == medicationId && m.SubjectId == s.SubjectId))
            .Select(s => (Guid?)s.SubjectId)
            .FirstOrDefaultAsync(ct);

    /// <summary>
    /// يرجّع Id الجدول الأساسي الحالي (Active=true & EndDate IS NULL) إن وجد وإلا يرجّع null.
    /// </summary>
    public async Task<Guid?> GetPrimaryScheduleIdIfExists(Guid subjectId, CancellationToken ct)
    {
        return await _db.Schedules
        .Where(s => s.SubjectId == subjectId && s.Active && s.EndDate == null)
        .Select(s => (Guid?)s.Id)
        .FirstOrDefaultAsync(ct);
    }

    // =========================================================
    // SCHEDULE ITEMS
    // =========================================================

    /// <summary>إنشاء/تحديث عنصر جدول لدواء داخل Schedule موجود.</summary>
    public async Task<Guid> CreateScheduleItemAsync(
        Guid scheduleId,
        Guid medicationId,
        string ruleJson,
        DateOnly? startDate,
        DateOnly? endDate,
        CancellationToken ct)
    {
        var item = await _db.ScheduleItems
            .FirstOrDefaultAsync(i => i.ScheduleId == scheduleId && i.MedicationId == medicationId, ct);

        if (item is null)
        {
            item = new ScheduleItem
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
        }
        else
        {
            item.RuleJson  = string.IsNullOrWhiteSpace(ruleJson) ? "{}" : ruleJson;
            item.StartDate = startDate;
            item.EndDate   = endDate;
            item.UpdatedAt = DateTimeOffset.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return item.Id;
    }

    // =========================================================
    // DOSES (queries & updates)
    // =========================================================

    public async Task<IReadOnlyList<Dose>> GetDosesAsync(
        Guid subjectId,
        DateOnly from,
        DateOnly to,
        CancellationToken ct)
    {
        var fromTs = new DateTimeOffset(from.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var toTs   = new DateTimeOffset(to.ToDateTime(TimeOnly.MaxValue), TimeSpan.Zero);

        return await _db.Doses.AsNoTracking()
            .Where(d => d.SubjectId == subjectId &&
                        d.PlannedAt >= fromTs &&
                        d.PlannedAt <= toTs)
            .OrderBy(d => d.PlannedAt)
            .ToListAsync(ct);
    }

    public Task<IReadOnlyList<Dose>> GetSubjectDosesAsync(
        Guid subjectId, DateOnly from, DateOnly to, CancellationToken ct)
        => GetDosesAsync(subjectId, from, to, ct);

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

    public Task<bool> UpdateDoseStatusAsync(
        Guid doseId,
        DoseStatus status,
        string? note,
        CancellationToken ct)
        => UpdateDoseStatusAsync(doseId, status.ToString(), note, ct);

    // =========================================================
    // QUICK CREATE (جدول أساسي واحد + دواء + ScheduleItem + جرعات)
    // =========================================================

    public sealed record QuickCreateResult(
        Guid ScheduleId, Guid ScheduleItemId, Guid MedicationId, int GeneratedDoses);

    public async Task<QuickCreateResult> QuickCreateAsync(
        Guid subjectId,
        string timezone,
        string medicationName,
        string? dosage,
        string? instructions,
        IReadOnlyList<string> times,
        IReadOnlyList<string> daysOfWeek,
        DateOnly startDate,
        DateOnly? endDate,
        CancellationToken ct,
        string? prescribedBy = null)
    {
        // 1) جدول أساسي واحد
        var schedule = await GetOrCreatePrimaryScheduleAsync(subjectId, timezone, startDate, ct);

        // 2) Upsert دواء
        var medication = await UpsertMedicationAsync(subjectId, medicationName, dosage, instructions, prescribedBy, ct);

        // 3) ScheduleItem (ruleJson بسيط)
        var ruleObj  = new { times, daysOfWeek };
        var ruleJson = JsonSerializer.Serialize(ruleObj);

        var item = await CreateOrUpdateScheduleItemAsync(
            schedule.Id, medication.Id, ruleJson, startDate, endDate, ct);

        // 4) الجرعات القادمة: حتى نهاية العلاج، أو 14 يوم إذا كان مفتوحاً
        var generated = await GenerateUpcomingDosesAsync(
            subjectId: subjectId,
            scheduleTimezone: schedule.Timezone ?? "Asia/Riyadh",
            scheduleItemId: item.Id,
            times: times,
            daysOfWeek: daysOfWeek,
            startDate: startDate,
            endDate: endDate,
            // A new prescription doesn't start with doses that were due earlier today.
            skipPast: prescribedBy is not null,
            ct: ct);

        return new QuickCreateResult(schedule.Id, item.Id, medication.Id, generated);
    }

    /// <summary>
    /// Plans more doses for medicines without a near end date. New ones only cover the next 14 days,
    /// so without this an ongoing medicine would quietly stop reminding.
    /// </summary>
    public async Task<int> TopUpDosesAsync(CancellationToken ct)
    {
        var soon = DateTimeOffset.UtcNow.AddDays(7);
        var soonDate = DateOnly.FromDateTime(soon.UtcDateTime);
        var added = 0;
        var last = Guid.Empty;
        while (true)
        {
            var batch = await _db.ScheduleItems.AsNoTracking()
                .Where(i => i.Id.CompareTo(last) > 0 && i.Schedule!.Active && (i.EndDate == null || i.EndDate > soonDate))
                .Where(i => !i.Doses.Any(d => d.PlannedAt > soon))
                .OrderBy(i => i.Id)
                .Take(100)
                .Select(i => new { i.Id, i.RuleJson, i.StartDate, i.EndDate, i.Schedule!.SubjectId, i.Schedule.Timezone })
                .ToListAsync(ct);
            if (batch.Count == 0) return added;

            foreach (var item in batch)
            {
                var (times, days) = ReadRule(item.RuleJson);
                if (times.Count == 0) continue;
                added += await GenerateUpcomingDosesAsync(
                    item.SubjectId, item.Timezone ?? "Asia/Riyadh", item.Id, times, days,
                    item.StartDate ?? DateOnly.MinValue, item.EndDate, skipPast: true, ct);
            }

            _db.ChangeTracker.Clear();
            last = batch[^1].Id;
        }
    }

    /// <summary>The rule is free-form JSON, and older rows may not have times.</summary>
    public static (IReadOnlyList<string> Times, IReadOnlyList<string> Days) ReadRule(string ruleJson)
    {
        using var rule = JsonDocument.Parse(ruleJson);
        return (ReadList("times"), ReadList("daysOfWeek"));

        List<string> ReadList(string name) =>
            rule.RootElement.ValueKind == JsonValueKind.Object
            && rule.RootElement.TryGetProperty(name, out var list) && list.ValueKind == JsonValueKind.Array
                ? list.EnumerateArray().Where(t => t.ValueKind == JsonValueKind.String).Select(t => t.GetString()!).ToList()
                : [];
    }

    // =========================================================
    // Helpers — QuickCreate parts
    // =========================================================

    private async Task<Schedule> GetOrCreatePrimaryScheduleAsync(
        Guid subjectId,
        string timezone,
        DateOnly startDate,
        CancellationToken ct)
    {
        var schedule = await _db.Schedules
            .FirstOrDefaultAsync(s => s.SubjectId == subjectId && s.Active && s.EndDate == null, ct);

        if (schedule is not null) return schedule;

        schedule = new Schedule
        {
            Id        = Guid.NewGuid(),
            SubjectId = subjectId,
            StartDate = startDate,
            EndDate   = null,      // جدول مفتوح
            Timezone  = timezone,
            Active    = true,
            RuleJson  = "{}",      // عام
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        _db.Schedules.Add(schedule);
        await _db.SaveChangesAsync(ct);
        return schedule;
    }

    private async Task<Medication> UpsertMedicationAsync(
        Guid subjectId,
        string name,
        string? dosage,
        string? instructions,
        string? prescribedBy,
        CancellationToken ct)
    {
        var norm = name.Trim().ToLowerInvariant();

        var med = await _db.Medications
            .FirstOrDefaultAsync(m => m.SubjectId == subjectId && m.Name.ToLower() == norm, ct);

        if (med is null)
        {
            med = new Medication
            {
                Id           = Guid.NewGuid(),
                SubjectId    = subjectId,
                Name         = name.Trim(),
                Dosage       = dosage ?? "",
                Instructions = instructions ?? "",
                PrescribedBy = prescribedBy,
                CreatedAt    = DateTimeOffset.UtcNow,
                UpdatedAt    = DateTimeOffset.UtcNow
            };
            _db.Medications.Add(med);
        }
        else
        {
            med.Dosage       = dosage       ?? med.Dosage;
            med.Instructions = instructions ?? med.Instructions;
            med.PrescribedBy = prescribedBy;
            med.UpdatedAt    = DateTimeOffset.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return med;
    }

    /// <summary>تنشئ أو تحدّث ScheduleItem لدواء داخل الجدول.</summary>
    private async Task<ScheduleItem> CreateOrUpdateScheduleItemAsync(
        Guid scheduleId,
        Guid medicationId,
        string ruleJson,
        DateOnly? startDate,
        DateOnly? endDate,
        CancellationToken ct)
    {
        var item = await _db.ScheduleItems
            .FirstOrDefaultAsync(i => i.ScheduleId == scheduleId && i.MedicationId == medicationId, ct);

        if (item is null)
        {
            item = new ScheduleItem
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
        }
        else
        {
            item.RuleJson  = string.IsNullOrWhiteSpace(ruleJson) ? "{}" : ruleJson;
            item.StartDate = startDate;
            item.EndDate   = endDate;
            item.UpdatedAt = DateTimeOffset.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return item;
    }

    private async Task<int> GenerateUpcomingDosesAsync(
        Guid subjectId,
        string scheduleTimezone,
        Guid scheduleItemId,
        IReadOnlyList<string> times,
        IReadOnlyList<string> daysOfWeek,
        DateOnly startDate,
        DateOnly? endDate,
        bool skipPast,
        CancellationToken ct)
    {
        // تحويل أسماء الأيام
        var allowedDays = new HashSet<DayOfWeek>();
        foreach (var d in daysOfWeek)
        {
            if (TryParseDay(d, out var dow))
                allowedDays.Add(dow);
        }

        // المنطقة الزمنية
        TimeZoneInfo tz;
        try { tz = TimeZoneInfo.FindSystemTimeZoneById(scheduleTimezone); }
        catch { tz = TimeZoneInfo.Utc; }

        var now = DateTimeOffset.UtcNow;
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(now, tz).DateTime);
        var from = startDate > today ? startDate : today;
        var to = endDate ?? from.AddDays(14);
        if (to > today.AddDays(MaximumDays)) to = today.AddDays(MaximumDays);

        var planned = new HashSet<DateTimeOffset>();
        for (var current = from; current <= to; current = current.AddDays(1))
        {
            if (allowedDays.Count > 0 && !allowedDays.Contains(current.DayOfWeek))
                continue;

            foreach (var t in times)
            {
                if (TimeOnly.TryParseExact(t, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var time))
                    planned.Add(new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(current.ToDateTime(time), tz)));
            }
        }

        if (skipPast) planned.RemoveWhere(p => p < now);

        var existing = await _db.Doses.Where(d => d.ScheduleItemId == scheduleItemId).ToListAsync(ct);

        // When the times or dates change, upcoming doses from the old plan must go.
        _db.Doses.RemoveRange(existing.Where(d =>
            d.Status == DoseStatus.Pending && d.PlannedAt > now && !planned.Contains(d.PlannedAt)));

        var missing = planned.Except(existing.Select(d => d.PlannedAt)).ToList();
        _db.Doses.AddRange(missing.Select(plannedAt => new Dose
        {
            Id             = Guid.NewGuid(),
            SubjectId      = subjectId,
            ScheduleItemId = scheduleItemId,
            PlannedAt      = plannedAt,
            Status         = DoseStatus.Pending,
            CreatedAt      = now
        }));

        await _db.SaveChangesAsync(ct);
        return missing.Count;
    }

    // =========================================================
    // Helpers — parsing
    // =========================================================

    private static bool TryParseDay(string input, out DayOfWeek dow)
    {
        switch (input.Trim().ToLowerInvariant())
        {
            case "sun":
            case "sunday":    dow = DayOfWeek.Sunday;    return true;
            case "mon":
            case "monday":    dow = DayOfWeek.Monday;    return true;
            case "tue":
            case "tuesday":   dow = DayOfWeek.Tuesday;   return true;
            case "wed":
            case "wednesday": dow = DayOfWeek.Wednesday; return true;
            case "thu":
            case "thursday":  dow = DayOfWeek.Thursday;  return true;
            case "fri":
            case "friday":    dow = DayOfWeek.Friday;    return true;
            case "sat":
            case "saturday":  dow = DayOfWeek.Saturday;  return true;
            default:
                dow = default;
                return false;
        }
    }

    private static bool TryParseStatus(string input, out DoseStatus status)
    {
        if (Enum.TryParse<DoseStatus>(input, ignoreCase: true, out var parsed))
        {
            status = parsed;
            return true;
        }

        switch (input.Trim().ToLowerInvariant())
        {
            case "pending":
            case "wait":   status = DoseStatus.Pending; return true;
            case "taken":
            case "done":   status = DoseStatus.Taken;   return true;
            case "missed":
            case "late":   status = DoseStatus.Missed;  return true;
            case "skipped":
            case "skip":   status = DoseStatus.Skipped; return true;
            default:       status = DoseStatus.Pending; return false;
        }
    }
}
