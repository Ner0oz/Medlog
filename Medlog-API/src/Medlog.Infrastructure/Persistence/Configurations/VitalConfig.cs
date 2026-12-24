
using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class VitalConfig : IEntityTypeConfiguration<Vital>
{
    public void Configure(EntityTypeBuilder<Vital> e)
    {
        e.ToTable("vitals", "public");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id).HasColumnName("id");
        e.Property(x => x.SubjectId).HasColumnName("subject_id");
        
        e.Property(x => x.Type)
         .HasColumnName("type")
         .HasConversion<string>(); 

        // --- NEW CONFIG ---
        e.Property(x => x.Subtype).HasColumnName("subtype");

        e.Property(x => x.Value1).HasColumnName("value1");
        e.Property(x => x.Value2).HasColumnName("value2");
        e.Property(x => x.Value3).HasColumnName("value3");
        e.Property(x => x.Unit).HasColumnName("unit");
        e.Property(x => x.RecordedAt).HasColumnName("recorded_at");
        e.Property(x => x.CreatedAt).HasColumnName("created_at");

        e.HasIndex(x => x.SubjectId);
        e.HasOne<Subject>().WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
    }
}