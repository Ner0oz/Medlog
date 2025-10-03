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
        e.Property(x => x.Timezone)  .HasColumnName("timezone").IsRequired();
        e.Property(x => x.Active)    .HasColumnName("active").IsRequired();

        // rule_json كـ jsonb + قيمة افتراضية {} + Required
        e.Property(x => x.RuleJson)
            .HasColumnName("rule_json")
            .HasColumnType("jsonb")
            .HasDefaultValueSql("'{}'::jsonb")
            .IsRequired();

        e.Property(x => x.CreatedAt) .HasColumnName("created_at");
        e.Property(x => x.UpdatedAt) .HasColumnName("updated_at");

        // Schedule -> ScheduleItems (بدون Navigation)
        e.HasMany<ScheduleItem>()
         .WithOne()
         .HasForeignKey(si => si.ScheduleId)
         .OnDelete(DeleteBehavior.Cascade);

        // جدول أساسي واحد لكل subject: Active=true & end_date IS NULL
        e.HasIndex(s => new { s.SubjectId, s.Active })
         .HasFilter("\"end_date\" IS NULL")
         .IsUnique();
    }
}
