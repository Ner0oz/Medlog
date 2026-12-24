using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Medications;

public sealed class MedicationsQueryService
{
    private readonly MedlogDbContext _db;
    public MedicationsQueryService(MedlogDbContext db) => _db = db;

    public sealed record MedicationRow(
        Guid ScheduleItemId,
        Guid MedicationId,
        string Name,
        string Dosage,
        DateOnly? StartDate,
        DateOnly? EndDate,
        bool Active,
        string? PrescribedBy
    );

    public async Task<(IReadOnlyList<MedicationRow> Current, IReadOnlyList<MedicationRow> Completed)>
        GetSummaryAsync(Guid subjectId, DateOnly today, CancellationToken ct)
    {
        // نجيب عناصر الأدوية المرتبطة بالـ subject
        var q =
            from si in _db.ScheduleItems.AsNoTracking()
            join s  in _db.Schedules.AsNoTracking()    on si.ScheduleId   equals s.Id
            join m  in _db.Medications.AsNoTracking()  on si.MedicationId equals m.Id
            where s.SubjectId == subjectId
            select new MedicationRow(
                si.Id,
                m.Id,
                m.Name,
                m.Dosage,
                si.StartDate,
                si.EndDate,
                s.Active,
                m.PrescribedBy
            );

        var list = await q.ToListAsync(ct);

        // الحالي: فعّال ولم ينته بعد (أو بدون تاريخ نهاية) وبدأ (أو بدون تاريخ بداية)
        var current = list
            .Where(r =>
                r.Active &&
                (!r.StartDate.HasValue || r.StartDate.Value <= today) &&
                (!r.EndDate.HasValue   || r.EndDate.Value   >= today)
            )
            .ToList();

        // المنتهي: له تاريخ نهاية أقل من اليوم
        var completed = list
            .Where(r => r.EndDate.HasValue && r.EndDate.Value < today)
            .ToList();

        return (current, completed);
    }
}
