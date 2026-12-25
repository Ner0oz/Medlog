using Medlog.Application.Common;
using Medlog.Domain.Entities;
using Medlog.Domain.Enums;
using Medlog.Infrastructure.Persistence;
using Medlog.Infrastructure.Schedules;

namespace Medlog.Infrastructure.Demo;

/// <summary>A made-up health record: two medicines and two weeks of readings.</summary>
public sealed class SampleRecord(MedlogDbContext db, ScheduleService schedules)
{
    /// <summary>Run this inside a transaction.</summary>
    /// <param name="shift">Added to the readings, so two people don't get the same ones.</param>
    public async Task AddAsync(Guid subjectId, CancellationToken ct, int shift = 0)
    {
        db.SubjectMetrics.Add(new SubjectMetrics
        {
            SubjectId = subjectId, HeightCm = 162, WeightKg = 74, HasDiabetes = true, HasHighBp = true,
        });

        await schedules.QuickCreateAsync(subjectId, Riyadh.TimeZone, "Metformin", "500 mg", "With food",
            ["08:00", "20:00"], [], Riyadh.Today, null, ct);
        await schedules.QuickCreateAsync(subjectId, Riyadh.TimeZone, "Warfarin", "5 mg", "Same time every day",
            ["18:00"], [], Riyadh.Today, null, ct);

        for (var daysAgo = 13; daysAgo >= 0; daysAgo--)
        {
            var time = DateTime.UtcNow.AddDays(-daysAgo).AddHours(-1);
            db.Vitals.Add(new Vital
            {
                Id = Guid.NewGuid(), SubjectId = subjectId, Type = VitalType.BloodPressure, Unit = "mmHg",
                Value1 = 132 + shift + daysAgo % 5 * 3, Value2 = 82 + daysAgo % 4 * 2, Value3 = 72 + daysAgo % 6, RecordedAt = time,
            });
            db.Vitals.Add(new Vital
            {
                Id = Guid.NewGuid(), SubjectId = subjectId, Type = VitalType.BloodSugar, Unit = "mg/dL",
                Value1 = 118 + shift + daysAgo % 7 * 4, RecordedAt = time,
            });
        }

        await db.SaveChangesAsync(ct);
    }
}
