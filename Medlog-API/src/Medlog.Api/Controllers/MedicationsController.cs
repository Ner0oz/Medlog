using Medlog.Application.Common;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Medications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Authorize]
[Produces("application/json")]
public sealed class MedicationsController : ControllerBase
{
    private readonly MedicationsQueryService _svc;
    private readonly ISubjectAccessService _access;
    private readonly ICurrentUser _current;

    public MedicationsController(MedicationsQueryService svc, ISubjectAccessService access, ICurrentUser current)
    {
        _svc = svc;
        _access = access;
        _current = current;
    }

    // ===================== DTOs =====================

    public sealed record GetBySubjectRequest(Guid SubjectId);

    public sealed record GetMedicationsRequest(Guid SubjectId, string? Status);

    public sealed record MedicationItemDto(
        Guid      ScheduleItemId,
        Guid      MedicationId,
        string    Name,
        string    Dosage,
        DateOnly? StartDate,
        DateOnly? EndDate,
        string?   PrescribedBy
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
        if (!await _access.CanViewAsync(body.SubjectId, _current.UserId, ct)) return Forbid();

        var today = Riyadh.Today;
        var (cur, comp) = await _svc.GetSummaryAsync(body.SubjectId, today, ct);

        var dto = new MedicationSummaryDto(
            cur.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate, r.PrescribedBy)).ToList(),
            comp.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate, r.PrescribedBy)).ToList()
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
        if (!await _access.CanViewAsync(body.SubjectId, _current.UserId, ct)) return Forbid();

        var today = Riyadh.Today;
        var (cur, comp) = await _svc.GetSummaryAsync(body.SubjectId, today, ct);

        var pick = body.Status?.ToLowerInvariant() switch
        {
            "completed" => comp,
            _            => cur // default: current
        };

        var list = pick
            .Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate, r.PrescribedBy))
            .ToList();

        return Ok(list);
    }
}
