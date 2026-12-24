using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class ScheduleConfig : IEntityTypeConfiguration<Schedule>
{
    public void Configure(EntityTypeBuilder<Schedule> e)
    {
        e.ToTable("schedules", "public");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id)        .HasColumnName("id");
        e.Property(x => x.SubjectId) .HasColumnName("subject_id");

        e.Property(x => x.StartDate) .HasColumnName("start_date");
        e.Property(x => x.EndDate)   .HasColumnName("end_date");

        // timezone اختياري
        e.Property(x => x.Timezone)  .HasColumnName("timezone").IsRequired(false);

        e.Property(x => x.Active)    .HasColumnName("active").IsRequired();

        // rule_json كـ jsonb
        e.Property(x => x.RuleJson)
         .HasColumnName("rule_json")
         .HasColumnType("jsonb");

        e.Property(x => x.CreatedAt) .HasColumnName("created_at");
        e.Property(x => x.UpdatedAt) .HasColumnName("updated_at");

        // العلاقة: Schedule (principal) -> ScheduleItem (dependent).
        // الـ FK فعلياً في جدول schedule_items، لذلك لا نعرّف أي FK هنا.
        e.HasMany<ScheduleItem>()
         .WithOne(si => si.Schedule)                 // ← كان WithOne() بدون تحديد
         .HasForeignKey(si => si.ScheduleId)
         .OnDelete(DeleteBehavior.Cascade);
        // جدول أساسي واحد مفتوح لكل subject
        e.HasIndex(s => new { s.SubjectId, s.Active })
         .HasFilter("\"end_date\" IS NULL")
         .IsUnique();

        // احترازي: تجاهل أي خاصية ظل/قديمة اسمها ScheduleId في الكلاس (إن وجدت).
        e.Ignore("ScheduleId");
        e.Ignore("MedicationId");

        e.HasOne<Subject>().WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
    }
}
