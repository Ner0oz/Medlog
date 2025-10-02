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

    // =======================
    // Local DTOs (request/response)
    // =======================

    // نستخدم JsonElement لتجنّب مشاكل التخلص من JsonDocument
    public sealed record CreateScheduleRequest(
        Guid SubjectId,
        DateOnly StartDate,
        DateOnly? EndDate,
        string Timezone,
        JsonElement? RuleJson // { "times": ["08:00","20:00"] } مثلاً
    );

    public sealed record CreateScheduleItemRequest(
        Guid ScheduleId,
        Guid MedicationId,
        JsonElement? RuleJson,   // اختياري
        DateOnly? StartDate,     // اختياري على مستوى الـ item
        DateOnly? EndDate        // اختياري على مستوى الـ item
    );

    // لتحديث حالة الجرعة
    public sealed record UpdateDoseStatusBody(
        string? Status,          // "pending" | "taken" | "missed" | "skipped"
        DoseStatus? EnumStatus,  // بديل Enum إن أحببت
        string? Note
    );

    // للـ GET استجابات مبسطة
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

    // =========================================================
    // POST /api/v1/schedules/schedules
    // إنشاء Schedule جديد
    // =========================================================
    [HttpPost("schedules/schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<object>> CreateSchedule(
        [FromBody] CreateScheduleRequest body,
        CancellationToken ct)
    {
        if (body is null)
            return BadRequest("Body is required.");

        // حوّل الـ JSON إلى نص خام قبل تمريره للخدمة
        var ruleRaw = body.RuleJson?.GetRawText() ?? "{}";

        var id = await _svc.CreateAsync(
            subjectId: body.SubjectId,
            startDate: body.StartDate,
            endDate: body.EndDate,
            timezone: body.Timezone,
            ruleJsonRaw: ruleRaw,
            ct: ct
        );

        return Ok(new { id });
    }

    // =========================================================
    // GET /api/v1/schedules/schedules
    // جميع الجداول
    // =========================================================
    [HttpGet("schedules/schedules")]
    public async Task<ActionResult<IReadOnlyList<ScheduleDto>>> GetSchedules(
        CancellationToken ct)
    {
        var items = await _svc.GetAllAsync(ct);
        var list = items.Select(s => new ScheduleDto(
            s.Id, s.SubjectId, s.StartDate, s.EndDate, s.Timezone, s.Active
        )).ToList();

        return Ok(list);
    }

    // =========================================================
    // POST /api/v1/schedules/items
    // إنشاء ScheduleItem (دواء ضمن جدول)
    // =========================================================
    [HttpPost("schedules/items")]
    [Consumes("application/json")]
    public async Task<ActionResult<object>> CreateScheduleItem(
        [FromBody] CreateScheduleItemRequest body,
        CancellationToken ct)
    {
        if (body is null)
            return BadRequest("Body is required.");

        var ruleRaw = body.RuleJson?.GetRawText() ?? "{}";

        var id = await _svc.CreateScheduleItemAsync(
            scheduleId: body.ScheduleId,
            medicationId: body.MedicationId,
            ruleJsonRaw: ruleRaw,
            startDate: body.StartDate,
            endDate: body.EndDate,
            ct: ct
        );

        return Ok(new { id });
    }

    // =========================================================
    // GET /api/v1/subjects/{subjectId}/doses?from=YYYY-MM-DD&to=YYYY-MM-DD
    // جرعات الفترة (لصفحة التذكيرات)
    // =========================================================
    [HttpGet("subjects/{subjectId:guid}/doses")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetSubjectDoses(
        [FromRoute] Guid subjectId,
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

    // =========================================================
    // GET /api/v1/subjects/{subjectId}/reminders?date=YYYY-MM-DD
    // تذكيرات اليوم الواحد (اختصار)
    // =========================================================
    [HttpGet("subjects/{subjectId:guid}/reminders")]
    public async Task<ActionResult<IReadOnlyList<DoseDto>>> GetRemindersForDate(
        [FromRoute] Guid subjectId,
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

    // =========================================================
    // POST /api/v1/schedules/doses/{id}/status
    // body: { "status":"taken|pending|missed|skipped" , "enumStatus": null|int , "note":"..." }
    // =========================================================
    [HttpPost("schedules/doses/{id:guid}/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatus(
        [FromRoute] Guid id,
        [FromBody] UpdateDoseStatusBody body,
        CancellationToken ct)
    {
        if (body is null) return BadRequest("Body is required.");

        bool ok;
        if (body.EnumStatus.HasValue)
        {
            ok = await _svc.UpdateDoseStatusAsync(id, body.EnumStatus.Value, body.Note, ct);
        }
        else if (!string.IsNullOrWhiteSpace(body.Status))
        {
            if (!Enum.TryParse<DoseStatus>(body.Status, true, out var statusEnum))
                return BadRequest("status must be one of: pending, taken, missed, skipped");

            ok = await _svc.UpdateDoseStatusAsync(id, statusEnum, body.Note, ct);
        }
        else
        {
            return BadRequest("Provide either 'status' or 'enumStatus'.");
        }

        return ok ? NoContent() : NotFound(new { message = "Dose not found" });
    }
}
