// src/Medlog.Api/Controllers/SchedulesController.cs
using System.Text.Json;
using Medlog.Domain.Entities;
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

    // ===== DTOs =====

    public sealed record CreateScheduleRequest(
        Guid SubjectId,
        DateOnly StartDate,
        DateOnly? EndDate,
        string Timezone,
        JsonElement? RuleJson // لاحظ: Nullable
    );

    public sealed record DoseStatusBody(string Status, string? Note);

    public sealed record ScheduleDto(
        Guid Id,
        Guid SubjectId,
        DateOnly StartDate,
        DateOnly? EndDate,
        string Timezone,
        bool Active
    );

    public sealed record DoseDto(
        Guid Id,
        Guid SubjectId,
        Guid ScheduleItemId,
        DateTimeOffset PlannedAt,
        string Status,
        DateTimeOffset? TakenAt,
        string? Note
    );

    // ====== 1) إنشاء Schedule ======
    // POST /api/v1/schedules/schedules
    [HttpPost("schedules/schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<object>> Create([FromBody] CreateScheduleRequest body, CancellationToken ct)
    {
        // نحول JsonElement? إلى نص JSON خام (أو "{}")
        string ruleJsonRaw = "{}";
        if (body.RuleJson is JsonElement el &&
            el.ValueKind != JsonValueKind.Null &&
            el.ValueKind != JsonValueKind.Undefined)
        {
            ruleJsonRaw = el.GetRawText();
        }

        var id = await _svc.CreateScheduleAsync(
            body.SubjectId,
            body.StartDate,
            body.EndDate,
            body.Timezone,
            ruleJsonRaw,
            ct
        );

        return Ok(new { id });
    }

    // ====== 2) استرجاع كل الـ Schedules ======
    // GET /api/v1/schedules/schedules
    [HttpGet("schedules/schedules")]
    public async Task<ActionResult<IReadOnlyList<ScheduleDto>>> GetAll(CancellationToken ct)
    {
        var items = await _svc.GetSchedulesAsync(ct);
        var list = items.Select(s => new ScheduleDto(
            s.Id, s.SubjectId, s.StartDate, s.EndDate, s.Timezone, s.Active
        )).ToList();

        return Ok(list);
    }

    // ====== 3) جرعات subject في فترة ======
    // GET /api/v1/subjects/{subjectId}/doses?from=YYYY-MM-DD&to=YYYY-MM-DD
    [HttpGet("subjects/{subjectId:guid}/doses")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetDosesForSubject(
        Guid subjectId,
        [FromQuery] DateOnly from,
        [FromQuery] DateOnly to,
        CancellationToken ct)
    {
        var doses = await _svc.GetSubjectDosesAsync(subjectId, from, to, ct);
        var dto = doses.Select(d => new DoseDto(
            d.Id,
            d.SubjectId,
            d.ScheduleItemId,
            d.PlannedAt,
            d.Status.ToString().ToLowerInvariant(),
            d.TakenAt,
            d.Note
        )).ToList();

        return Ok(dto);
    }

    // ====== 4) تحديث حالة جرعة ======
    // POST /api/v1/schedules/doses/{id}/status
    // body: { "status": "taken|pending|missed|skipped", "note": "..." }
    [HttpPost("schedules/doses/{id:guid}/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatus(
        Guid id,
        [FromBody] DoseStatusBody body,
        CancellationToken ct)
    {
        if (!Enum.TryParse<DoseStatus>(body.Status, ignoreCase: true, out var statusEnum))
            return BadRequest("status must be one of: pending, taken, missed, skipped");

        var ok = await _svc.UpdateDoseStatusAsync(id, statusEnum, body.Note, ct);
        if (!ok) return NotFound();

        return NoContent();
    }

    // ====== 5) إنشاء ScheduleItem ======
    public sealed record CreateScheduleItemRequest(
        Guid ScheduleId,
        Guid MedicationId,
        JsonElement? RuleJson,   // Nullable
        DateOnly? StartDate,
        DateOnly? EndDate
    );

    // POST /api/v1/schedules/items
    [HttpPost("schedules/items")]
    [Consumes("application/json")]
    public async Task<ActionResult<object>> CreateItem(
        [FromBody] CreateScheduleItemRequest body,
        CancellationToken ct)
    {
        string ruleJsonRaw = "{}";
        if (body.RuleJson is JsonElement el &&
            el.ValueKind != JsonValueKind.Null &&
            el.ValueKind != JsonValueKind.Undefined)
        {
            ruleJsonRaw = el.GetRawText();
        }

        var id = await _svc.CreateScheduleItemAsync(
            body.ScheduleId,
            body.MedicationId,
            ruleJsonRaw,
            body.StartDate,
            body.EndDate,
            ct
        );

        return Ok(new { id });
    }

    // ====== 6) تذكيرات يوم محدد ======
    // GET /api/v1/subjects/{subjectId}/reminders?date=YYYY-MM-DD
    [HttpGet("subjects/{subjectId:guid}/reminders")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetRemindersForDate(
        Guid subjectId,
        [FromQuery] DateOnly date,
        CancellationToken ct)
    {
        var doses = await _svc.GetSubjectDosesAsync(subjectId, date, date, ct);
        var dto = doses.Select(d => new DoseDto(
            d.Id, d.SubjectId, d.ScheduleItemId, d.PlannedAt,
            d.Status.ToString().ToLowerInvariant(), d.TakenAt, d.Note
        )).ToList();

        return Ok(dto);
    }
}
