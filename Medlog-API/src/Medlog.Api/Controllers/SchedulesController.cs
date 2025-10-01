using System.Text.Json;
using Medlog.Application.Schedules.DTOs;
using Medlog.Infrastructure.Schedules;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Produces("application/json")]
public sealed class SchedulesController : ControllerBase
{
    private readonly ScheduleService _svc;

    public SchedulesController(ScheduleService svc) => _svc = svc;

    // POST /api/v1/schedules/schedules
    // ينشئ جدول واحد للمريض + عناصره (أدوية) ويولد جرعات اليوم الأول
    [HttpPost("schedules/schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<ScheduleDto>> CreateSchedule(
        [FromBody] CreateScheduleRequest body,
        CancellationToken ct)
    {
        var dto = await _svc.CreateScheduleAsync(body, ct);
        return Ok(dto);
    }

    // GET /api/v1/schedules/schedules?subjectId=...&includeCompleted=false
    // يعيد كل جداول المريض مع عناصرها (نرشّح الحالي/المنتهي حسب includeCompleted)
    [HttpGet("schedules/schedules")]
    public async Task<ActionResult<IReadOnlyList<ScheduleDto>>> GetSchedules(
        [FromQuery] Guid subjectId,
        [FromQuery] bool includeCompleted = false,
        CancellationToken ct = default)
    {
        var list = await _svc.GetSchedulesAsync(subjectId, includeCompleted, ct);
        return Ok(list);
    }

    // GET /api/v1/subjects/{subjectId}/doses?from=YYYY-MM-DD&to=YYYY-MM-DD
    // جرعات للواجهة اليومية
    [HttpGet("subjects/{subjectId:guid}/doses")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetDoses(
        [FromRoute] Guid subjectId,
        [FromQuery] DateOnly from,
        [FromQuery] DateOnly to,
        CancellationToken ct)
    {
        var doses = await _svc.GetDosesAsync(subjectId, from, to, ct);
        return Ok(doses);
    }

    // POST /api/v1/schedules/doses/{id}/status
    // Body: { "status":"taken", "note":"after breakfast" }
    [HttpPost("schedules/doses/{id:guid}/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatus(
        [FromRoute] Guid id,
        [FromBody] UpdateDoseStatusRequest body,
        CancellationToken ct)
    {
        await _svc.UpdateDoseStatusAsync(id, body.Status, body.Note, ct);
        return NoContent();
    }
}
