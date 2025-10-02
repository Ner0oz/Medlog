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
        e.Property(x => x.ScheduleId)   .HasColumnName("schedule_id");
        e.Property(x => x.MedicationId) .HasColumnName("medication_id");
        e.Property(x => x.RuleJson)     .HasColumnName("rule_json");   // JsonDocument (أو string) تمشي
        e.Property(x => x.StartDate)    .HasColumnName("start_date");
        e.Property(x => x.EndDate)      .HasColumnName("end_date");
        e.Property(x => x.CreatedAt)    .HasColumnName("created_at");
        e.Property(x => x.UpdatedAt)    .HasColumnName("updated_at");

        // ScheduleItem -> Schedule (بدون الحاجة لـ Schedule.Items)
        e.HasOne<Schedule>()
         .WithMany()
         .HasForeignKey(x => x.ScheduleId)
         .OnDelete(DeleteBehavior.Cascade);

        // ScheduleItem -> Medication (بدون الحاجة لـ Medication.ScheduleItems)
        e.HasOne<Medication>()
         .WithMany()
         .HasForeignKey(x => x.MedicationId)
         .OnDelete(DeleteBehavior.Restrict);

        // علاقة ScheduleItem -> Doses نتركها لـ DoseConfig (من طرف الجرعة)
    }
}
