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
        bool Active);

    public async Task<(IReadOnlyList<MedicationRow> Current, IReadOnlyList<MedicationRow> Completed)>
        GetSummaryAsync(Guid subjectId, DateOnly today, CancellationToken ct)
    {
        var q =
            from si in _db.ScheduleItems.AsNoTracking()
            join s in _db.Schedules.AsNoTracking() on si.ScheduleId equals s.Id
            join m in _db.Medications.AsNoTracking() on si.MedicationId equals m.Id
            where s.SubjectId == subjectId
            select new MedicationRow(
                si.Id,
                m.Id,
                m.Name,
                m.Dosage,
                si.StartDate,
                si.EndDate,
                s.Active
            );

        var list = await q.ToListAsync(ct);

        bool IsCurrent(MedicationRow r)
            => r.Active
               && (r.StartDate is null || r.StartDate.Value <= today)
               && (r.EndDate   is null || r.EndDate.Value   >= today);

        var current   = list.Where(IsCurrent).ToList();
        var completed = list.Except(current).ToList();

        return (current, completed);
    }
}

