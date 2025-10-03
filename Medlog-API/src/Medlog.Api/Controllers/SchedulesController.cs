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
    // ruleJson نستقبلها كـ JsonElement ثم نحولها نص داخل الأكشن
    public sealed record CreateScheduleRequest(
        Guid SubjectId,
        DateOnly StartDate,
        DateOnly? EndDate,
        string Timezone,
        JsonElement? RuleJson
    );

    public sealed record CreateScheduleItemRequest(
        Guid ScheduleId,
        Guid MedicationId,
        JsonElement RuleJson,
        DateOnly? StartDate,
        DateOnly? EndDate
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

    // POST /api/v1/schedules/schedules
   // POST /api/v1/schedules/schedules
[HttpPost("schedules/schedules")]
[Consumes("application/json")]
public async Task<ActionResult<object>> Create([FromBody] CreateScheduleRequest body, CancellationToken ct)
{
    try
    {
        // ruleJson في الـDTO هو JsonDocument?
        // لازم نمرره للـService كنص خام:
  string ruleJsonRaw =
        body.RuleJson is JsonElement el &&
        el.ValueKind is not JsonValueKind.Undefined and not JsonValueKind.Null
            ? el.GetRawText()
            : "{}";

        var id = await _svc.CreateAsync(
            body.SubjectId,
            body.StartDate,
            body.EndDate,
            body.Timezone,
            ruleJsonRaw,
            ct
        );

        return Ok(new { id });
    }
    catch (Exception ex)
    {
        // يخلي Swagger يطلع سبب الخطأ بدل 500 صامتة
        return Problem(statusCode: 500, title: "Create schedule failed", detail: ex.Message);
    }
}

    // GET /api/v1/schedules/schedules
    [HttpGet("schedules/schedules")]
    public async Task<ActionResult<IReadOnlyList<ScheduleDto>>> GetAll(CancellationToken ct)
    {
        var items = await _svc.GetAllAsync(ct);
        var list = items.Select(s => new ScheduleDto(
            s.Id, s.SubjectId, s.StartDate, s.EndDate, s.Timezone, s.Active
        )).ToList();
        return Ok(list);
    }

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

    // POST /api/v1/schedules/doses/{id}/status
    // body: { "status":"taken|pending|missed|skipped", "note":"..." }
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

    // POST /api/v1/schedules/items
    [HttpPost("schedules/items")]
    [Consumes("application/json")]
    public async Task<ActionResult<object>> CreateItem([FromBody] CreateScheduleItemRequest body, CancellationToken ct)
    {
        var ruleRaw = body.RuleJson.ValueKind == JsonValueKind.Undefined
        ? "{}"
        : body.RuleJson.GetRawText();

        var id = await _svc.CreateScheduleItemAsync(
            body.ScheduleId,
            body.MedicationId,
            ruleRaw,
            body.StartDate,
            body.EndDate,
            ct
        );

        return Ok(new { id });
    }

    // GET /api/v1/subjects/{subjectId}/reminders?date=YYYY-MM-DD
    [HttpGet("subjects/{subjectId:guid}/reminders")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetRemindersForDate(
        Guid subjectId,
        [FromQuery] DateOnly date,
        CancellationToken ct)
    {
        var doses = await _svc.GetSubjectDosesAsync(subjectId, date, date, ct);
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
}
