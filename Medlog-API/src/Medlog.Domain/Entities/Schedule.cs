using System;
using System.Collections.Generic;
using System.Text.Json;

namespace Medlog.Domain.Entities;

public sealed class Schedule
{
    public Guid Id { get; set; }
    public Guid SubjectId { get; set; }

    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string Timezone { get; set; } = "Asia/Riyadh";
    public bool Active { get; set; } = true;

    // للتوافق مع السكيما: rule_json موجود على schedules
    public JsonDocument RuleJson { get; set; } = JsonDocument.Parse("{}");

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    // لو حبيت تستخدمه لاحقاً
   public List<ScheduleItem> Items { get; set; } = new();
}
