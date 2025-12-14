using System.Text.Json;
using Medlog.Infrastructure.Schedules;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/schedules")]
[Produces("application/json")]
public sealed class SchedulesQuickController : ControllerBase
{
    private readonly ScheduleService _svc;
    public SchedulesQuickController(ScheduleService svc) => _svc = svc;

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
