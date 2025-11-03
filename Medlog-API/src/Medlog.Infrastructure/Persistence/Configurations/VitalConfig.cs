using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class VitalConfig : IEntityTypeConfiguration<Vital>
{
    public void Configure(EntityTypeBuilder<Vital> e)
    {
        // This must match your Supabase table name
        e.ToTable("vitals", "public"); 
        
        e.HasKey(x => x.Id);

        e.Property(x => x.Id)        .HasColumnName("id");
        e.Property(x => x.SubjectId) .HasColumnName("subject_id");
        
        // This tells EF to map your C# enum to the "vital_type" enum in Postgres
        e.Property(x => x.Type)      .HasColumnName("type").HasColumnType("vital_type");

        e.Property(x => x.Value1)    .HasColumnName("value1");
        e.Property(x => x.Value2)    .HasColumnName("value2");
        e.Property(x => x.Value3)    .HasColumnName("value3");

        e.Property(x => x.Unit)      .HasColumnName("unit");

        e.Property(x => x.RecordedAt).HasColumnName("recorded_at");
        e.Property(x => x.CreatedAt) .HasColumnName("created_at");

        // Creates an index for faster searching by subject
        e.HasIndex(x => x.SubjectId);
    }
}
