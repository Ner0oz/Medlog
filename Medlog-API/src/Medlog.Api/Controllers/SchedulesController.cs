using Microsoft.AspNetCore.Mvc;
using Medlog.Infrastructure.Schedules;
using Medlog.Application.Schedules.DTOs;
using Medlog.Domain.Entities;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/schedules")]
public sealed class SchedulesController : ControllerBase
{
    private readonly ScheduleService _svc;
    public SchedulesController(ScheduleService svc) => _svc = svc;

    // POST /api/v1/schedules
    [HttpPost("schedules")]
    public async Task<ActionResult<ScheduleDto>> Create([FromBody] CreateScheduleRequest body, CancellationToken ct)
    {
        var id = await _svc.CreateAsync(
            body.SubjectId,
            body.MedicationId,
            body.StartDate,
            body.EndDate,
            body.Timezone,
            body.RuleJson,
            ct
        );

        var s = await _svc.GetByIdAsync(id, ct);
        if (s is null) return NotFound();

        return Ok(new ScheduleDto(
            s.Id, s.SubjectId, s.MedicationId, s.StartDate, s.EndDate, s.Timezone, s.Active, s.RuleJson
        ));
    }

    // GET /api/v1/schedules?medicationId=...
    [HttpGet("schedules")]
    public async Task<ActionResult<List<ScheduleDto>>> GetByMedication([FromQuery] Guid medicationId, CancellationToken ct)
    {
        var list = await _svc.GetByMedicationAsync(medicationId, ct);
        var res = list.Select(s => new ScheduleDto(
            s.Id, s.SubjectId, s.MedicationId, s.StartDate, s.EndDate, s.Timezone, s.Active, s.RuleJson
        )).ToList();
        return Ok(res);
    }

    // Doses listing by subject within a date range:
    // Use a unique, non-colliding route (NOT plain "doses").
    [HttpGet("~/api/v1/subjects/{subjectId:guid}/doses")]
    public async Task<ActionResult<List<DoseDto>>> GetDoses([FromRoute] Guid subjectId, [FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken ct)
    {
        var doses = await _svc.GetDosesAsync(subjectId, from, to, ct);
        var res = doses.Select(d => new DoseDto(
            d.Id, d.ScheduleId, d.SubjectId, d.PlannedAt, d.Status.ToString().ToLowerInvariant(), d.TakenAt, d.Note
        )).ToList();
        return Ok(res);
    }

    // POST /api/v1/doses/{id}/status
    [HttpPost("doses/{id:guid}/status")]
    public async Task<IActionResult> UpdateDoseStatus([FromRoute] Guid id, [FromBody] UpdateDoseStatusRequest body, CancellationToken ct)
    {
        var status = body.Status.ToLowerInvariant() switch
        {
            "taken"   => DoseStatus.Taken,
            "skipped" => DoseStatus.Skipped,
            "snoozed" => DoseStatus.Snoozed,
            _         => DoseStatus.Pending
        };

        var ok = await _svc.MarkDoseStatusAsync(id, status, body.Note, ct);
        return ok ? NoContent() : NotFound();
    }
}
