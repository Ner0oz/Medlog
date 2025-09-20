using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class DoseConfig : IEntityTypeConfiguration<Dose>
{
    public void Configure(EntityTypeBuilder<Dose> e)
    {
        e.ToTable("doses");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id).HasColumnName("id");
        e.Property(x => x.SubjectId).HasColumnName("subject_id");
        e.Property(x => x.ScheduleId).HasColumnName("schedule_id");
        e.Property(x => x.PlannedAt).HasColumnName("planned_at");

        // PostgreSQL enum dose_status — we keep CLR as string;
        // sending 'pending'/'taken'/etc works with PG enum labels.
        e.Property(x => x.Status).HasColumnName("status");

        e.Property(x => x.TakenAt).HasColumnName("taken_at");
        e.Property(x => x.Note).HasColumnName("note");
        e.Property(x => x.CreatedAt).HasColumnName("created_at");

        e.HasIndex(x => new { x.SubjectId, x.PlannedAt });
        e.HasIndex(x => x.PlannedAt);
    }
}

