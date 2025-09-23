using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Medlog.Domain.Entities;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class ScheduleConfig : IEntityTypeConfiguration<Schedule>
{
    public void Configure(EntityTypeBuilder<Schedule> b)
    {
        // اسم الجدول
        b.ToTable("schedules");

        // المفتاح
        b.HasKey(x => x.Id);

        // ثبّت أسماء الأعمدة بالحروف الصغيرة (بدون اقتباس)
        b.Property(x => x.Id)           .HasColumnName("id");
        b.Property(x => x.SubjectId)    .HasColumnName("subject_id");
        b.Property(x => x.MedicationId) .HasColumnName("medication_id");
        b.Property(x => x.StartDate)    .HasColumnName("start_date");
        b.Property(x => x.EndDate)      .HasColumnName("end_date");
        b.Property(x => x.Timezone)     .HasColumnName("timezone");
        b.Property(x => x.Active)       .HasColumnName("active");
        b.Property(x => x.CreatedAt)    .HasColumnName("created_at");
        b.Property(x => x.UpdatedAt)    .HasColumnName("updated_at");

        // jsonb
        b.Property(x => x.RuleJson)
         .HasColumnName("rule_json")
         .HasColumnType("jsonb");
    }
}
