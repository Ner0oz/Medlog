using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class ScheduleConfig : IEntityTypeConfiguration<Schedule>
{
    public void Configure(EntityTypeBuilder<Schedule> e)
    {
        e.ToTable("schedules");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id).HasColumnName("id");
        e.Property(x => x.SubjectId).HasColumnName("subject_id");
        e.Property(x => x.MedicationId).HasColumnName("medication_id");
        e.Property(x => x.StartDate).HasColumnName("start_date");
        e.Property(x => x.EndDate).HasColumnName("end_date");
        e.Property(x => x.Timezone).HasColumnName("timezone");
        e.Property(x => x.Active).HasColumnName("active");
        e.Property(x => x.RuleJson).HasColumnName("rule_json");
        e.Property(x => x.CreatedAt).HasColumnName("created_at");
        e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

        e.HasIndex(x => new { x.SubjectId, x.Active });
    }
}
