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

    public sealed record MedicationItemDto(
        Guid ScheduleItemId,
        Guid MedicationId,
        string Name,
        string Dosage,
        DateOnly? StartDate,
        DateOnly? EndDate
    );

    public sealed record MedicationSummaryDto(
        List<MedicationItemDto> Current,
        List<MedicationItemDto> Completed
    );

    // GET /api/v1/subjects/{subjectId}/medications/summary
    [HttpGet("subjects/{subjectId:guid}/medications/summary")]
    public async Task<ActionResult<MedicationSummaryDto>> GetSummary(Guid subjectId, CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var (cur, comp) = await _svc.GetSummaryAsync(subjectId, today, ct);

        var dto = new MedicationSummaryDto(
            cur.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate)).ToList(),
            comp.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate)).ToList()
        );

        return Ok(dto);
    }

    // GET /api/v1/subjects/{subjectId}/medications?status=current|completed
    [HttpGet("subjects/{subjectId:guid}/medications")]
    public async Task<ActionResult<List<MedicationItemDto>>> GetByStatus(Guid subjectId, [FromQuery] string status, CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var (cur, comp) = await _svc.GetSummaryAsync(subjectId, today, ct);

        var pick = status?.ToLowerInvariant() switch
        {
            "current"   => cur,
            "completed" => comp,
            _ => cur
        };

        var list = pick.Select(r => new MedicationItemDto(r.ScheduleItemId, r.MedicationId, r.Name, r.Dosage, r.StartDate, r.EndDate)).ToList();
        return Ok(list);
    }
}
