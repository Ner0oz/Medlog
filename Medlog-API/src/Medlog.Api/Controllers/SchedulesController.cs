using System.Text.Json;
using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Schedules;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

// TODO: DbContext ns/type
using Medlog.Infrastructure.Persistence; // <-- عدّل للمسار الفعلي لكونتكستك

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Authorize]
[Produces("application/json")]
public sealed class SchedulesController : ControllerBase
{
    private readonly ScheduleService _svc;
    private readonly MedlogDbContext _db; // TODO: DbContext type
    private readonly ISubjectAccessService _access;
    private readonly ICurrentUser _current;

    // عدلت الكونستركتر لحقن الـ DbContext
    public SchedulesController(
        ScheduleService svc, MedlogDbContext db, ISubjectAccessService access, ICurrentUser current)
    {
        _svc = svc;
        _db = db;
        _access = access;
        _current = current;
    }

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

    // ====== NEW: DTOs لرد الريمايندر الغني ======
    public sealed record MedicationBriefDto(
        Guid Id, string Name, string? Dosage, string? Instructions
    );

    public sealed record ReminderViewDto(
        Guid DoseId,
        Guid ScheduleItemId,
        DateTimeOffset PlannedAtUtc,
        string PlannedAtLocal, // "yyyy-MM-dd HH:mm" (أو غيّر التنسيق)
        string Status,
        MedicationBriefDto Medication
    );

    public sealed record RemindersResponse(
        DateOnly Day,
        IReadOnlyList<ReminderViewDto> Reminders
    );

    // ========= 1) إنشاء Schedule (JSON فقط) =========
    // POST /api/v1/schedules/schedules
    [HttpPost("schedules/schedules")]
    [Consumes("application/json")]
    public async Task<ActionResult<CreateScheduleResponse>> Create([FromBody] CreateScheduleRequest body, CancellationToken ct)
    {
        if (!await _access.CanEditAsync(body.SubjectId, _current.UserId, ct)) return Forbid();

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
        var items = await _svc.GetSchedulesAsync(_current.UserId, ct);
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
        if (!await _access.CanViewAsync(body.SubjectId, _current.UserId, ct)) return Forbid();

        var doses = await _svc.GetSubjectDosesAsync(body.SubjectId, body.From, body.To, ct);
        var dto = doses.Select(d => new DoseDto(
            d.Id, d.SubjectId, d.ScheduleItemId, d.PlannedAt,
            d.Status.ToString().ToLowerInvariant(), d.TakenAt, d.Note
        )).ToList();

        return Ok(dto);
    }

    // ========= 4) تذكيرات يوم محدد (JSON) — مُحسَّن =========
    // POST /api/v1/subjects/reminders
    [HttpPost("subjects/reminders")]
    [Consumes("application/json")]
    public async Task<ActionResult<RemindersResponse>> GetReminders([FromBody] RemindersBody body, CancellationToken ct)
    {
        if (!await _access.CanViewAsync(body.SubjectId, _current.UserId, ct)) return Forbid();

        // 1) جرعات هذا اليوم (كما كنّا)
        var doses = await _svc.GetSubjectDosesAsync(body.SubjectId, body.Date, body.Date, ct);
        if (doses.Count == 0)
            return Ok(new RemindersResponse(body.Date, Array.Empty<ReminderViewDto>()));

        // 2) جهّز Lookup لِـ scheduleItemId -> (medication، timezone)
        var itemIds = doses.Select(d => d.ScheduleItemId).Distinct().ToList();

        var itemQuery =
            from si in _db.ScheduleItems.AsNoTracking()
            join s  in _db.Schedules.AsNoTracking()   on si.ScheduleId   equals s.Id
            join m  in _db.Medications.AsNoTracking() on si.MedicationId equals m.Id
            where itemIds.Contains(si.Id)
            select new
            {
                si.Id,
                ScheduleTimezone = s.Timezone,
                Medication = new MedicationBriefDto(m.Id, m.Name, m.Dosage, m.Instructions)
            };

        var itemMap = await itemQuery.ToDictionaryAsync(x => x.Id, x => new { x.ScheduleTimezone, x.Medication }, ct);

        // 3) ابنِ الرد الغني مع تحويل الوقت محليًا حسب الـ schedule.timezone
        var result = new List<ReminderViewDto>(doses.Count);
        foreach (var d in doses.OrderBy(x => x.PlannedAt))
        {
            if (!itemMap.TryGetValue(d.ScheduleItemId, out var meta))
                continue; // safety

            TimeZoneInfo tz;
            try { tz = TimeZoneInfo.FindSystemTimeZoneById(meta.ScheduleTimezone); }
            catch { tz = TimeZoneInfo.Utc; }

            var local = TimeZoneInfo.ConvertTime(d.PlannedAt, tz);
            result.Add(new ReminderViewDto(
                DoseId: d.Id,
                ScheduleItemId: d.ScheduleItemId,
                PlannedAtUtc: d.PlannedAt,
                PlannedAtLocal: local.ToString("yyyy-MM-dd HH:mm"),
                Status: d.Status.ToString().ToLowerInvariant(),
                Medication: meta.Medication
            ));
        }

        return Ok(new RemindersResponse(body.Date, result));
    }

    // ========= 5) تحديث حالة جرعة (JSON فقط) =========
    // POST /api/v1/schedules/doses/status
    [HttpPost("schedules/doses/status")]
    [Consumes("application/json")]
    public async Task<IActionResult> UpdateDoseStatus([FromBody] DoseStatusBody body, CancellationToken ct)
    {
        if (!Enum.TryParse<DoseStatus>(body.Status, ignoreCase: true, out var statusEnum))
            return BadRequest("status must be one of: pending, taken, missed, skipped");

        // Someone else's dose looks the same as a missing one.
        var subjectId = await _svc.GetDoseSubjectIdAsync(body.Id, ct);
        if (subjectId is null || !await _access.CanEditAsync(subjectId.Value, _current.UserId, ct))
            return NotFound();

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
        // The schedule and the medication must belong to the same person, and the caller must be allowed to edit them.
        var subjectId = await _svc.GetSharedSubjectIdAsync(body.ScheduleId, body.MedicationId, ct);
        if (subjectId is null || !await _access.CanEditAsync(subjectId.Value, _current.UserId, ct))
            return NotFound();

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
