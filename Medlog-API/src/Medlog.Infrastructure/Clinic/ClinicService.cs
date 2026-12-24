using System.Globalization;
using System.Text.Json;
using Medlog.Application.Clinic;
using Medlog.Application.Common;
using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Enums;
using Medlog.Infrastructure.Persistence;
using Medlog.Infrastructure.Schedules;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Clinic;

/// <summary>
/// What a doctor can do with a patient's record during a Mawid visit.
/// Mawid has already checked the appointment and the patient's consent before it calls.
/// </summary>
public sealed class ClinicService(MedlogDbContext db, IInteractionService interactions, ScheduleService schedules)
{
    private const int ReadingsPerType = 30;

    public async Task<ClinicRecord> GetRecordAsync(Guid userId, CancellationToken ct)
    {
        var subjectId = await GetSubjectIdAsync(userId, ct);
        var profile = await db.UserProfiles.AsNoTracking().SingleOrDefaultAsync(p => p.UserId == userId, ct);
        var metrics = await db.SubjectMetrics.AsNoTracking().SingleOrDefaultAsync(m => m.SubjectId == subjectId, ct);

        return new ClinicRecord(
            $"{profile?.FirstName} {profile?.LastName}".Trim(),
            profile?.Dob,
            metrics?.HeightCm, metrics?.WeightKg, metrics?.HasDiabetes ?? false, metrics?.HasHighBp ?? false,
            await GetMedicationsAsync(subjectId, ct),
            await GetReadingsAsync(subjectId, VitalType.BloodPressure, ct),
            await GetReadingsAsync(subjectId, VitalType.BloodSugar, ct));
    }

    /// <summary>
    /// Saves the medicine and plans its doses. If it may clash with a current medicine, or can't be checked,
    /// nothing is saved until the doctor accepts the warnings.
    /// </summary>
    public async Task<PrescribeResult> PrescribeAsync(Guid userId, string doctor, PrescribeRequest request, CancellationToken ct)
    {
        Validate(request);
        var subjectId = await GetSubjectIdAsync(userId, ct);
        var name = request.Name.Trim();

        var warnings = new List<InteractionWarning>();
        var notChecked = new SortedSet<string>(StringComparer.OrdinalIgnoreCase);
        var others = (await GetMedicationsAsync(subjectId, ct))
            .Where(m => !string.Equals(m.Name, name, StringComparison.OrdinalIgnoreCase));
        foreach (var other in others)
        {
            var check = await interactions.CheckAsync([name, other.Name], ct);
            warnings.AddRange(check.Results.Select(r => new InteractionWarning(other.Name, r.Severity, r.Summary)));
            notChecked.UnionWith(check.NotFound);
        }

        if ((warnings.Count > 0 || notChecked.Count > 0) && !request.AcceptWarnings)
            return new PrescribeResult(false, warnings, [.. notChecked], 0);

        var today = Riyadh.Today;
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var saved = await schedules.QuickCreateAsync(
            subjectId, Riyadh.TimeZone, name, request.Dosage.Trim(), request.Instructions?.Trim(),
            request.Times, [], today, request.Days is { } days ? today.AddDays(days - 1) : null, ct,
            prescribedBy: doctor);
        await transaction.CommitAsync(ct);

        return new PrescribeResult(true, warnings, [.. notChecked], saved.GeneratedDoses);
    }

    private async Task<IReadOnlyList<ClinicMedication>> GetMedicationsAsync(Guid subjectId, CancellationToken ct)
    {
        var today = Riyadh.Today;
        var items = await db.ScheduleItems.AsNoTracking()
            .Where(i => i.Schedule!.SubjectId == subjectId && i.Schedule.Active && (i.EndDate == null || i.EndDate >= today))
            .OrderBy(i => i.Medication!.Name)
            .Select(i => new { i.Medication, i.RuleJson, i.StartDate, i.EndDate })
            .ToListAsync(ct);

        return items.Select(i => new ClinicMedication(
            i.Medication!.Name, i.Medication.Dosage, i.Medication.Instructions, ReadTimes(i.RuleJson),
            i.StartDate, i.EndDate, i.Medication.PrescribedBy)).ToList();
    }

    private async Task<IReadOnlyList<ClinicReading>> GetReadingsAsync(Guid subjectId, VitalType type, CancellationToken ct) =>
        await db.Vitals.AsNoTracking()
            .Where(v => v.SubjectId == subjectId && v.Type == type)
            .OrderByDescending(v => v.RecordedAt)
            .Take(ReadingsPerType)
            .Select(v => new ClinicReading(v.RecordedAt, v.Value1, v.Value2, v.Value3, v.Unit))
            .ToListAsync(ct);

    private async Task<Guid> GetSubjectIdAsync(Guid userId, CancellationToken ct) =>
        await db.Subjects.Where(s => s.AccountUserId == userId && s.Type == "self").Select(s => s.Id).SingleAsync(ct);

    // The rule is free-form JSON, and older rows may not have times.
    private static IReadOnlyList<string> ReadTimes(string ruleJson)
    {
        using var rule = JsonDocument.Parse(ruleJson);
        return rule.RootElement.ValueKind == JsonValueKind.Object
            && rule.RootElement.TryGetProperty("times", out var times) && times.ValueKind == JsonValueKind.Array
                ? times.EnumerateArray().Where(t => t.ValueKind == JsonValueKind.String).Select(t => t.GetString()!).ToList()
                : [];
    }

    private static void Validate(PrescribeRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Length > 200)
            throw new InvalidRequestException("Enter a medicine name of up to 200 characters.");
        if (string.IsNullOrWhiteSpace(request.Dosage) || request.Dosage.Length > 100)
            throw new InvalidRequestException("Enter a dosage of up to 100 characters.");
        if (request.Instructions?.Length > 500)
            throw new InvalidRequestException("Use up to 500 characters for the instructions.");
        if (request.Days is < 1 or > ScheduleService.MaximumDays)
            throw new InvalidRequestException($"Use 1 to {ScheduleService.MaximumDays} days, or leave it out for ongoing treatment.");
        if (request.Times is not { Count: >= 1 and <= 8 } || request.Times.Distinct().Count() != request.Times.Count
            || !request.Times.All(t => TimeOnly.TryParseExact(t, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out _)))
            throw new InvalidRequestException("Send 1 to 8 different times, such as 08:00.");
    }
}
