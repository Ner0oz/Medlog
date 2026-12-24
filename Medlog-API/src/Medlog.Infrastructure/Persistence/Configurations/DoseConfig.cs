// src/Medlog.Infrastructure/Persistence/Configurations/DoseConfig.cs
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

        e.Property(x => x.Id)             .HasColumnName("id");
        e.Property(x => x.SubjectId)      .HasColumnName("subject_id");
        e.Property(x => x.PlannedAt)      .HasColumnName("planned_at");
        e.Property(x => x.CreatedAt)      .HasColumnName("created_at");

        // FK
        e.Property(x => x.ScheduleItemId) .HasColumnName("schedule_item_id").IsRequired();

        // نخزن الحالة كنص (حل بسيط ومستقر)
        e.Property(x => x.Status)
         .HasConversion<string>()      // enum <-> string
         .HasColumnName("status")
         .HasColumnType("text")        // العمود صار نص
         .HasMaxLength(16);

        e.Property(x => x.TakenAt).HasColumnName("taken_at");
        e.Property(x => x.Note)   .HasColumnName("note");

        e.HasOne(d => d.ScheduleItem)
         .WithMany(si => si.Doses)
         .HasForeignKey(d => d.ScheduleItemId)
         .OnDelete(DeleteBehavior.Cascade);

        e.Ignore("ScheduleItemId1");

        e.HasOne<Subject>().WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
        e.HasIndex(x => new { x.SubjectId, x.PlannedAt });
    }
}
