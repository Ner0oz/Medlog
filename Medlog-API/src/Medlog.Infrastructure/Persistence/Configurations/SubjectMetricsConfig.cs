using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class SubjectMetricsConfig : IEntityTypeConfiguration<SubjectMetrics>
{
    public void Configure(EntityTypeBuilder<SubjectMetrics> e)
    {
        e.ToTable("subject_metrics", "public");
        e.HasKey(x => x.SubjectId);

        e.Property(x => x.SubjectId).HasColumnName("subject_id");
        e.Property(x => x.HeightCm).HasColumnName("height_cm");
        e.Property(x => x.WeightKg).HasColumnName("weight_kg");
        e.Property(x => x.HasDiabetes).HasColumnName("has_diabetes").HasDefaultValue(false);
        e.Property(x => x.HasHighBp).HasColumnName("has_high_bp").HasDefaultValue(false);

        e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

        e.HasOne<Subject>()
          .WithOne()
          .HasForeignKey<SubjectMetrics>(x => x.SubjectId)
          .OnDelete(DeleteBehavior.Cascade);
    }
}