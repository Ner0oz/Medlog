using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Application.Common;
using Medlog.Domain.Entities;
using Medlog.Domain.Enums;
using Medlog.Infrastructure.Persistence;
using Medlog.Infrastructure.Schedules;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Api;

/// <summary>Made-up people and a short list of sample interactions, so the app can be tried without DrugBank.</summary>
public static class DemoData
{
    public const string PatientEmail = "patient@medlog.example";
    public const string RelativeEmail = "relative@medlog.example";

    /// <param name="mawidPatientId">The demo patient in Mawid, so both systems show the same person.</param>
    public static async Task SeedAsync(
        IServiceProvider services, string password, Guid? mawidPatientId, CancellationToken ct = default)
    {
        var db = services.GetRequiredService<MedlogDbContext>();
        await db.Database.ExecuteSqlRawAsync(SampleInteractionsSql, ct);

        if (await db.Users.AnyAsync(u => u.Email == PatientEmail, ct)) return;

        var mediator = services.GetRequiredService<IMediator>();
        var schedules = services.GetRequiredService<ScheduleService>();

        // One transaction, so a failed start never leaves half of the demo behind.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var patient = await mediator.Send(new Signup(new SignupRequest(
            PatientEmail, password, "Sara", "Demo", new DateOnly(1968, 4, 12), "0500000001")), ct);
        var relative = await mediator.Send(new Signup(new SignupRequest(
            RelativeEmail, password, "Omar", "Demo", new DateOnly(1995, 9, 3), "0500000002")), ct);

        var subjectId = await db.Subjects.Where(s => s.AccountUserId == patient.User.Id).Select(s => s.Id).SingleAsync(ct);
        db.SubjectAccess.Add(new SubjectAccess(relative.User.Id, subjectId, "editor", "mother"));
        db.SubjectMetrics.Add(new SubjectMetrics
        {
            SubjectId = subjectId, HeightCm = 162, WeightKg = 74, HasDiabetes = true, HasHighBp = true,
        });

        if (mawidPatientId is { } mawidId)
            (await db.Users.SingleAsync(u => u.Id == patient.User.Id, ct)).LinkToMawid(mawidId);

        var today = Riyadh.Today;
        await schedules.QuickCreateAsync(subjectId, "Asia/Riyadh", "Metformin", "500 mg", "With food",
            ["08:00", "20:00"], [], today, null, ct);
        await schedules.QuickCreateAsync(subjectId, "Asia/Riyadh", "Warfarin", "5 mg", "Same time every day",
            ["18:00"], [], today, null, ct);

        for (var daysAgo = 13; daysAgo >= 0; daysAgo--)
        {
            var time = DateTime.UtcNow.AddDays(-daysAgo).AddHours(-1);
            db.Vitals.Add(new Vital
            {
                Id = Guid.NewGuid(), SubjectId = subjectId, Type = VitalType.BloodPressure, Unit = "mmHg",
                Value1 = 132 + daysAgo % 5 * 3, Value2 = 82 + daysAgo % 4 * 2, Value3 = 72 + daysAgo % 6, RecordedAt = time,
            });
            db.Vitals.Add(new Vital
            {
                Id = Guid.NewGuid(), SubjectId = subjectId, Type = VitalType.BloodSugar, Unit = "mg/dL",
                Value1 = 118 + daysAgo % 7 * 4, RecordedAt = time,
            });
        }

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }

    // Well-known pairs described in our own words. The ids are ours, not DrugBank's. Not medical advice.
    // Skipped when real data has been imported.
    private const string SampleInteractionsSql = """
        do $$
        begin
          if exists (select 1 from public.drugs) then return; end if;

          insert into public.drugs (drugbank_id, name) values
            ('SAMPLE-01', 'Warfarin'), ('SAMPLE-02', 'Aspirin'), ('SAMPLE-03', 'Ibuprofen'),
            ('SAMPLE-04', 'Simvastatin'), ('SAMPLE-05', 'Clarithromycin'), ('SAMPLE-06', 'Lisinopril'),
            ('SAMPLE-07', 'Spironolactone'), ('SAMPLE-08', 'Sildenafil'), ('SAMPLE-09', 'Nitroglycerin'),
            ('SAMPLE-10', 'Levothyroxine'), ('SAMPLE-11', 'Calcium carbonate'), ('SAMPLE-12', 'Metformin'),
            ('SAMPLE-13', 'Paracetamol');

          -- Spelled the way the search normalises names: lower case, letters and digits only.
          insert into public.drug_names (drugbank_id, name_norm)
            select drugbank_id, regexp_replace(lower(name), '[^a-z0-9]+', '', 'g') from public.drugs;
          insert into public.drug_names (drugbank_id, name_norm) values
            ('SAMPLE-13', 'acetaminophen'), ('SAMPLE-13', 'panadol'), ('SAMPLE-02', 'acetylsalicylicacid');

          insert into public.interactions (a_id, b_id, severity, summary) values
            ('SAMPLE-01', 'SAMPLE-02', 'high', 'Taking these together raises the risk of serious bleeding.'),
            ('SAMPLE-01', 'SAMPLE-03', 'high', 'Taking these together raises the risk of serious bleeding.'),
            ('SAMPLE-01', 'SAMPLE-05', 'high', 'The antibiotic can make warfarin stronger, so bleeding is more likely.'),
            ('SAMPLE-01', 'SAMPLE-13', 'moderate', 'Regular paracetamol can make warfarin slightly stronger.'),
            ('SAMPLE-02', 'SAMPLE-03', 'moderate', 'Ibuprofen can weaken the heart protection of low-dose aspirin.'),
            ('SAMPLE-03', 'SAMPLE-06', 'moderate', 'Ibuprofen can weaken the blood pressure medicine and strain the kidneys.'),
            ('SAMPLE-04', 'SAMPLE-05', 'high', 'The antibiotic can raise simvastatin levels and cause muscle damage.'),
            ('SAMPLE-06', 'SAMPLE-07', 'high', 'Both raise potassium, which can affect the heart.'),
            ('SAMPLE-08', 'SAMPLE-09', 'high', 'Taking these together can cause a dangerous drop in blood pressure.'),
            ('SAMPLE-10', 'SAMPLE-11', 'moderate', 'Calcium blocks the thyroid medicine. Take them at least four hours apart.');
        end $$;
        """;
}
