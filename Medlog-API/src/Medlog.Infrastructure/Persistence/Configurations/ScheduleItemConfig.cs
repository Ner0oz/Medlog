// src/Medlog.Infrastructure/Persistence/Configurations/ScheduleItemConfig.cs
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

        e.Property(x => x.RuleJson)
            .HasColumnName("rule_json")
            .HasColumnType("jsonb");

        e.Property(x => x.StartDate).HasColumnName("start_date");
        e.Property(x => x.EndDate)  .HasColumnName("end_date");
        e.Property(x => x.CreatedAt).HasColumnName("created_at");
        e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

        // ScheduleItem (dependent) -> Schedule (principal)
        e.HasOne(si => si.Schedule)
            .WithMany(s => s.Items)          // explicit inverse nav to avoid shadow FKs
            .HasForeignKey(si => si.ScheduleId)
            .OnDelete(DeleteBehavior.Cascade);

        // ScheduleItem -> Medication (one-to-many)
        e.HasOne(si => si.Medication)
            .WithMany(m => m.ScheduleItems)  // <-- IMPORTANT: map to Medication navigation
            .HasForeignKey(si => si.MedicationId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
