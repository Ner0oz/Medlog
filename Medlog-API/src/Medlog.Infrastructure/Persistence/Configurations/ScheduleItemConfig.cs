using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class ScheduleItemConfig : IEntityTypeConfiguration<ScheduleItem>
{
    public void Configure(EntityTypeBuilder<ScheduleItem> e)
    {
        e.ToTable("schedule_items", "public");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id)           .HasColumnName("id");
        e.Property(x => x.ScheduleId)   .HasColumnName("schedule_id").IsRequired();
        e.Property(x => x.MedicationId) .HasColumnName("medication_id").IsRequired();

        // rule_json كـ jsonb + {} افتراضي + Required
        e.Property(x => x.RuleJson)
            .HasColumnName("rule_json")
            .HasColumnType("jsonb")
            .HasDefaultValueSql("'{}'::jsonb")
            .IsRequired();

        e.Property(x => x.StartDate)    .HasColumnName("start_date");
        e.Property(x => x.EndDate)      .HasColumnName("end_date");
        e.Property(x => x.CreatedAt)    .HasColumnName("created_at");
        e.Property(x => x.UpdatedAt)    .HasColumnName("updated_at");

        // ScheduleItem -> Schedule
        e.HasOne<Schedule>()
         .WithMany()
         .HasForeignKey(x => x.ScheduleId)
         .OnDelete(DeleteBehavior.Cascade);

        // ScheduleItem -> Medication
        e.HasOne<Medication>()
         .WithMany()
         .HasForeignKey(x => x.MedicationId)
         .OnDelete(DeleteBehavior.Restrict);
    }
}
