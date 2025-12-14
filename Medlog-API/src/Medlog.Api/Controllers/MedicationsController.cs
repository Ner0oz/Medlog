using Medlog.Infrastructure.Medications;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Produces("application/json")]
public sealed class MedicationsController : ControllerBase
{
    private readonly MedicationsQueryService _svc;
    public MedicationsController(MedicationsQueryService svc) => _svc = svc;

    // ===================== DTOs =====================

    public sealed record GetBySubjectRequest(Guid SubjectId);

    public sealed record GetMedicationsRequest(Guid SubjectId, string? Status);

    public sealed record MedicationItemDto(
        Guid      ScheduleItemId,
        Guid      MedicationId,
        string    Name,
        string    Dosage,
        DateOnly? StartDate,
        DateOnly? EndDate
    );

    public sealed record MedicationSummaryDto(
        List<MedicationItemDto> Current,
        List<MedicationItemDto> Completed
    );

    // ===================== Endpoints =====================

    /// <summary>
    /// إرجاع ملخص الأدوية (الحالية + المنتهية) للـsubject المحدد.
    /// </summary>
    /// <remarks>
    /// Body:
    /// {
    ///   "subjectId": "GUID"
    /// }
    /// </remarks>
    [HttpPost("subjects/medications/summary")]
    public async Task<ActionResult<MedicationSummaryDto>> GetSummary(
        [FromBody] GetBySubjectRequest body,
        CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var (cur, comp) = await _svc.GetSummaryAsync(body.SubjectId, today, ct);

        var dto = new MedicationSummaryDto(
            cur.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate)).ToList(),
            comp.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate)).ToList()
        );

        return Ok(dto);
    }

    /// <summary>
    /// إرجاع قائمة مسطّحة من الأدوية للـsubject (current أو completed عبر الـstatus).
    /// </summary>
    /// <remarks>
    /// Body:
    /// {
    ///   "subjectId": "GUID",
    ///   "status": "current" | "completed"   // اختياري، الافتراضي current
    /// }
    /// </remarks>
    [HttpPost("subjects/medications")]
    public async Task<ActionResult<List<MedicationItemDto>>> GetByStatus(
        [FromBody] GetMedicationsRequest body,
        CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var (cur, comp) = await _svc.GetSummaryAsync(body.SubjectId, today, ct);

        var pick = body.Status?.ToLowerInvariant() switch
        {
            "completed" => comp,
            _            => cur // default: current
        };

        var list = pick
            .Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate))
            .ToList();

        return Ok(list);
    }
}
