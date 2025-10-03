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
        e.Property(x => x.Timezone)  .HasColumnName("timezone");
        e.Property(x => x.Active)    .HasColumnName("active");

        // rule_json (jsonb) — سواء JsonDocument أو string، نفس الاسم
        e.Property(x => x.RuleJson)  .HasColumnName("rule_json");
          
        e.Property(x => x.CreatedAt) .HasColumnName("created_at");
        e.Property(x => x.UpdatedAt) .HasColumnName("updated_at");

        // واحد إلى متعدد مع ScheduleItem بدون الاعتماد على Navigation
        e.HasMany<ScheduleItem>()
         .WithOne()
         .HasForeignKey(si => si.ScheduleId)
         .OnDelete(DeleteBehavior.Cascade);
    }
}
