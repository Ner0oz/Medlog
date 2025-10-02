using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class DoseConfig : IEntityTypeConfiguration<Dose>
{
    public void Configure(EntityTypeBuilder<Dose> e)
    {
        e.ToTable("doses", "public");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id)            .HasColumnName("id");
        e.Property(x => x.SubjectId)     .HasColumnName("subject_id");
        e.Property(x => x.ScheduleItemId).HasColumnName("schedule_item_id");
        e.Property(x => x.PlannedAt)     .HasColumnName("planned_at");

        // status كـ string
        e.Property(x => x.Status)
         .HasConversion<string>()
         .HasColumnName("status")
         .HasMaxLength(16);

        e.Property(x => x.TakenAt)   .HasColumnName("taken_at");
        e.Property(x => x.Note)      .HasColumnName("note");
        e.Property(x => x.CreatedAt) .HasColumnName("created_at");

        // Dose -> ScheduleItem (بدون الحاجة لـ ScheduleItem.Doses)
        e.HasOne<ScheduleItem>()
         .WithMany()
         .HasForeignKey(x => x.ScheduleItemId)
         .OnDelete(DeleteBehavior.Cascade);
    }
}
