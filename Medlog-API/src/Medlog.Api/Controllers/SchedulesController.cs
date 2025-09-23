// src/Medlog.Api/Controllers/SchedulesController.cs
using Microsoft.AspNetCore.Mvc;
using Medlog.Infrastructure.Schedules;
using Medlog.Application.Schedules.DTOs;
using Medlog.Domain.Entities;
using System.Text.Json;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Produces("application/json")]
public sealed class SchedulesController : ControllerBase
{
    private readonly ScheduleService _svc;

    public SchedulesController(ScheduleService svc) => _svc = svc;

    // POST /api/v1/schedules
    // Body: CreateScheduleRequest (RuleJson = JsonDocument?)
    [HttpPost("schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<ScheduleDto>> Create(
        [FromBody] CreateScheduleRequest body,
        CancellationToken ct)
    {
        var rule = body.RuleJson ?? JsonDocument.Parse("{}");

        var id = await _svc.CreateAsync(
            body.SubjectId,
            body.MedicationId,
            body.StartDate,
            body.EndDate,
            body.Timezone,
            rule,
            ct
        );

        var sched = await _svc.GetByIdAsync(id, ct);
        if (sched is null) return NotFound();

        var dto = new ScheduleDto(
            sched.Id,
            sched.SubjectId,
            sched.MedicationId,
            sched.StartDate,
            sched.EndDate,
            sched.Timezone,
            sched.Active,
            sched.RuleJson
        );

        return Ok(dto);
    }

    // GET /api/v1/schedules
    [HttpGet("schedules")]
    public async Task<ActionResult<IReadOnlyList<ScheduleDto>>> GetAll(CancellationToken ct)
    {
        var items = await _svc.GetAllAsync(ct);
        var list = items.Select(s => new ScheduleDto(
            s.Id,
            s.SubjectId,
            s.MedicationId,
            s.StartDate,
            s.EndDate,
            s.Timezone,
            s.Active,
            s.RuleJson
        )).ToList();

        return Ok(list);
    }

    // POST /api/v1/subjects/doses
    // Body: { "subjectId": "...", "from": "YYYY-MM-DD", "to": "YYYY-MM-DD" }
    [HttpPost("subjects/doses")]
    [Consumes("application/json")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> QueryDoses(
        [FromBody] QueryDosesRequest body,
        CancellationToken ct)
    {
        var doses = await _svc.GetDosesAsync(body.SubjectId, body.From, body.To, ct);

        var dto = doses.Select(d => new DoseDto(
            d.Id,
            d.ScheduleId,
            d.SubjectId,
            d.PlannedAt,
            d.Status,
            d.TakenAt,
            d.Note
        )).ToList();

        return Ok(dto);
    }

    // POST /api/v1/schedules/doses/status
    // Body: { "id": "...", "status": "taken|pending|missed|skipped", "note": "..." }
    [HttpPost("schedules/doses/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatusByBody(
        [FromBody] UpdateDoseStatusByBodyRequest body,
        CancellationToken ct)
    {
        if (!Enum.TryParse<DoseStatus>(body.Status, ignoreCase: true, out var status))
            return BadRequest("status must be one of: pending, taken, missed, skipped");

        var ok = await _svc.MarkDoseStatusAsync(body.Id, status, body.Note, ct);
        if (!ok) return NotFound();

        return NoContent();
    }
}
