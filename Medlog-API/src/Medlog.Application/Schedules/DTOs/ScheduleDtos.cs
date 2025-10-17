using System.Text.Json;

namespace Medlog.Application.Schedules.DTOs;

// طلب إنشاء جدول واحد ومعه عناصر متعددة (أدوية)
public sealed record CreateScheduleRequest(
    Guid SubjectId,
    DateOnly StartDate,
    DateOnly? EndDate,
    string Timezone,
    List<CreateScheduleItem> Items
);

public sealed record CreateScheduleItem(
    Guid? MedicationId,          // إن وجد نستخدمه، وإلا ننشئ دواء جديد بالاسم+الجرعة
    string? MedicationName,
    string? Dosage,
    JsonDocument RuleJson,       // مثل: { "times": ["08:00","20:00"] }
    DateOnly? StartDate,         // اختياري على مستوى الـ item
    DateOnly? EndDate            // اختياري على مستوى الـ item
);

// استرجاع جدول مع عناصره
public sealed record ScheduleDto(
    Guid Id,
    Guid SubjectId,
    DateOnly StartDate,
    DateOnly? EndDate,
    string Timezone,
    bool Active,
    List<ScheduleItemDto> Items
);

public sealed record ScheduleItemDto(
    Guid Id,
    Guid MedicationId,
    string MedicationName,
    string Dosage,
    JsonDocument RuleJson,
    DateOnly? StartDate,
    DateOnly? EndDate
);

// جرعة للواجهة اليومية
public sealed record DoseDto(
    Guid Id,
    Guid SubjectId,
    Guid ScheduleItemId,
    DateTimeOffset PlannedAt,
    string Status,           // enum محفوظ كنص
    DateTimeOffset? TakenAt,
    string? Note,
    string MedicationName,
    string Dosage
);

// تحديث حالة الجرعة
public sealed record UpdateDoseStatusRequest(
    string Status,           // pending/taken/missed/skipped
    string? Note
);
