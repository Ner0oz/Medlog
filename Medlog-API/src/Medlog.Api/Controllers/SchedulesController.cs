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

    // ========= DTOs =========

    public sealed record CreateScheduleRequest(
        Guid SubjectId,
        DateOnly StartDate,
        DateOnly? EndDate,
        string Timezone,
        JsonElement? RuleJson
    );

    public sealed record CreateScheduleResponse(Guid Id);

    public sealed record ScheduleDto(
        Guid Id,
        Guid SubjectId,
        DateOnly StartDate,
        DateOnly? EndDate,
        string Timezone,
        bool Active
    );

    public sealed record DoseStatusBody(Guid Id, string Status, string? Note);

    public sealed record DoseDto(
        Guid Id,
        Guid SubjectId,
        Guid ScheduleItemId,
        DateTimeOffset PlannedAt,
        string Status,
        DateTimeOffset? TakenAt,
        string? Note
    );

    public sealed record DosesRangeBody(Guid SubjectId, DateOnly From, DateOnly To);
    public sealed record RemindersBody(Guid SubjectId, DateOnly Date);

    public sealed record CreateScheduleItemRequest(
        Guid ScheduleId,
        Guid MedicationId,
        JsonElement? RuleJson,
        DateOnly? StartDate,
        DateOnly? EndDate
    );

    // ========= 1) إنشاء Schedule (JSON فقط) =========
    // POST /api/v1/schedules/schedules
    [HttpPost("schedules/schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<CreateScheduleResponse>> Create([FromBody] CreateScheduleRequest body, CancellationToken ct)
    {
        // فحص جدول أساسي سابق
        var existingId = await _svc.GetPrimaryScheduleIdIfExists(body.SubjectId, ct);
        if (existingId is not null)
            return Conflict(new { message = "Primary schedule already exists", id = existingId });

        // ruleJson إلى نص
        var ruleJsonRaw = (body.RuleJson.HasValue &&
                           body.RuleJson.Value.ValueKind != JsonValueKind.Null &&
                           body.RuleJson.Value.ValueKind != JsonValueKind.Undefined)
            ? body.RuleJson.Value.GetRawText()
            : "{}";

        var id = await _svc.CreateScheduleAsync(
            body.SubjectId, body.StartDate, body.EndDate, body.Timezone, ruleJsonRaw, ct
        );

        return StatusCode(StatusCodes.Status201Created, new CreateScheduleResponse(id));
    }

    // ========= 2) قراءة كل الجداول (JSON فقط) =========
    // POST /api/v1/schedules/list
    [HttpPost("schedules/list")]
    public async Task<ActionResult<IReadOnlyList<ScheduleDto>>> List(CancellationToken ct)
    {
        var items = await _svc.GetSchedulesAsync(ct);
        var list = items.Select(s => new ScheduleDto(
            s.Id, s.SubjectId, s.StartDate, s.EndDate, s.Timezone, s.Active
        )).ToList();

        return Ok(list);
    }

    // ========= 3) جرعات فترة (JSON فقط) =========
    // POST /api/v1/subjects/doses
    [HttpPost("subjects/doses")]
    [Consumes("application/json")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetDoses([FromBody] DosesRangeBody body, CancellationToken ct)
    {
        var doses = await _svc.GetSubjectDosesAsync(body.SubjectId, body.From, body.To, ct);
        var dto = doses.Select(d => new DoseDto(
            d.Id, d.SubjectId, d.ScheduleItemId, d.PlannedAt,
            d.Status.ToString().ToLowerInvariant(), d.TakenAt, d.Note
        )).ToList();

        return Ok(dto);
    }

    // ========= 4) تذكيرات يوم محدد (JSON فقط) =========
    // POST /api/v1/subjects/reminders
    [HttpPost("subjects/reminders")]
    [Consumes("application/json")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetReminders([FromBody] RemindersBody body, CancellationToken ct)
    {
        var doses = await _svc.GetSubjectDosesAsync(body.SubjectId, body.Date, body.Date, ct);
        var dto = doses.Select(d => new DoseDto(
            d.Id, d.SubjectId, d.ScheduleItemId, d.PlannedAt,
            d.Status.ToString().ToLowerInvariant(), d.TakenAt, d.Note
        )).ToList();

        return Ok(dto);
    }

    // ========= 5) تحديث حالة جرعة (JSON فقط) =========
    // POST /api/v1/schedules/doses/status
    [HttpPost("schedules/doses/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatus([FromBody] DoseStatusBody body, CancellationToken ct)
    {
        if (!Enum.TryParse<DoseStatus>(body.Status, ignoreCase: true, out var statusEnum))
            return BadRequest("status must be one of: pending, taken, missed, skipped");

        var ok = await _svc.UpdateDoseStatusAsync(body.Id, statusEnum, body.Note, ct);
        if (!ok) return NotFound();

        return NoContent();
    }

    // ========= 6) إنشاء ScheduleItem (JSON فقط) =========
    // POST /api/v1/schedules/items
    [HttpPost("schedules/items")]
    [Consumes("application/json")]
    public async Task<ActionResult<object>> CreateItem([FromBody] CreateScheduleItemRequest body, CancellationToken ct)
    {
        var ruleJsonRaw = (body.RuleJson.HasValue &&
                           body.RuleJson.Value.ValueKind != JsonValueKind.Null &&
                           body.RuleJson.Value.ValueKind != JsonValueKind.Undefined)
            ? body.RuleJson.Value.GetRawText()
            : "{}";

        var id = await _svc.CreateScheduleItemAsync(
            body.ScheduleId, body.MedicationId, ruleJsonRaw, body.StartDate, body.EndDate, ct
        );

        return Ok(new { id });
    }
}
