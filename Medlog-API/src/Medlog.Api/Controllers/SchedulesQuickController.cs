using System.Text.Json;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Schedules;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/schedules")]
[Authorize]
[Produces("application/json")]
public sealed class SchedulesQuickController : ControllerBase
{
    private readonly ScheduleService _svc;
    private readonly ISubjectAccessService _access;
    private readonly ICurrentUser _current;

    public SchedulesQuickController(ScheduleService svc, ISubjectAccessService access, ICurrentUser current)
    {
        _svc = svc;
        _access = access;
        _current = current;
    }

    // ===== DTOs =====
    public sealed record MedicationInput(string Name, string? Dosage, string? Instructions);
    public sealed record RuleInput(List<string> Times, List<string>? DaysOfWeek);
    public sealed record PeriodInput(DateOnly? StartDate, DateOnly? EndDate);

    public sealed record QuickCreateRequest(
        Guid SubjectId,
        string Timezone,
        MedicationInput Medication,
        RuleInput Rule,
        PeriodInput? Period // اختياري: لو ما أرسل، نستخدم اليوم كبداية
    );

    public sealed record QuickCreateResponse(
        Guid ScheduleId,
        Guid ScheduleItemId,
        Guid MedicationId,
        int GeneratedDoses
    );

    /// <summary>
    /// ينشئ (أو يجلب) الجدول الأساسي للـ Subject، يعمل upsert للدواء،
    /// ثم يضيف ScheduleItem للقواعد، ويولد جرعات لعدد أيام قادم (مثلاً 14).
    /// </summary>
    [HttpPost("quick")]
    public async Task<ActionResult<QuickCreateResponse>> Quick([FromBody] QuickCreateRequest body, CancellationToken ct)
    {
        if (!await _access.CanEditAsync(body.SubjectId, _current.UserId, ct)) return Forbid();

        var res = await _svc.QuickCreateAsync(
            subjectId: body.SubjectId,
            timezone: body.Timezone,
            medicationName: body.Medication.Name,
            dosage: body.Medication.Dosage,
            instructions: body.Medication.Instructions,
            times: body.Rule.Times,
            daysOfWeek: body.Rule.DaysOfWeek ?? new List<string>(),
            startDate: body.Period?.StartDate ?? DateOnly.FromDateTime(DateTime.UtcNow.Date),
            endDate: body.Period?.EndDate, // نخليه null لو جدول مفتوح
            ct: ct
        );

        return Ok(new QuickCreateResponse(
            res.ScheduleId,
            res.ScheduleItemId,
            res.MedicationId,
            res.GeneratedDoses
        ));
    }
}
