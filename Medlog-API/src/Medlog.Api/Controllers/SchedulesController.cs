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

    public SchedulesController(ScheduleService svc)
    {
        _svc = svc;
    }

    // POST /api/v1/schedules
    [HttpPost("schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<ScheduleDto>> Create(
        [FromBody] CreateScheduleRequest body,
        CancellationToken ct)
    {
        // RuleJson يجب أن يكون JsonDocument وليس كائن مجهول
        JsonDocument rule = body.RuleJson ?? JsonDocument.Parse("{}");

        var id = await _svc.CreateAsync(
            body.SubjectId,
            body.MedicationId,
            body.StartDate,
            body.EndDate,
            body.Timezone,
            rule,
            ct);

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
        // لو GetAllAsync يرجّع كيانات Schedule، نحولها لـ DTOs
        var items = await _svc.GetAllAsync(ct); // تأكد أن الميثود موجودة في الخدمة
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

    // GET /api/v1/subjects/{subjectId}/doses?from=YYYY-MM-DD&to=YYYY-MM-DD
    [HttpGet("subjects/{subjectId:guid}/doses")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetDoses(
        [FromRoute] Guid subjectId,
        [FromQuery] DateOnly from,
        [FromQuery] DateOnly to,
        CancellationToken ct)
    {
        var doses = await _svc.GetDosesAsync(subjectId, from, to, ct);
        var dto = doses.Select(d => new DoseDto(
            d.Id,
            d.SubjectId,
            d.ScheduleId,
            d.PlannedAt,   // DateTimeOffset
            d.Status,      // string (pending/taken/missed/skipped)
            d.TakenAt,     // DateTimeOffset?
            d.Note
        )).ToList();

        return Ok(dto);
    }

    // POST /api/v1/schedules/doses/{id}/status
    [HttpPost("schedules/doses/{id:guid}/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatus(
        [FromRoute] Guid id,
        [FromBody] UpdateDoseStatusRequest body,
        CancellationToken ct)
    {
        // حوّل النص إلى DoseStatus (case-insensitive)
        if (!Enum.TryParse<DoseStatus>(body.Status, ignoreCase: true, out var status))
            return BadRequest("status must be one of: pending, taken, missed, skipped");

        var ok = await _svc.MarkDoseStatusAsync(id, status, body.Note, ct);
        if (!ok) return NotFound();

        return NoContent();
    }
}
