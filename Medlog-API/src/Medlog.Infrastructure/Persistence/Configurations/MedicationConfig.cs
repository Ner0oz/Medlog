using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class MedicationConfig : IEntityTypeConfiguration<Medication>
{
    public void Configure(EntityTypeBuilder<Medication> e)
    {
        e.ToTable("medications", "public");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id)          .HasColumnName("id");
        e.Property(x => x.SubjectId)   .HasColumnName("subject_id");
        e.Property(x => x.Name)        .HasColumnName("name");
        e.Property(x => x.Dosage)      .HasColumnName("dosage");
        e.Property(x => x.Instructions).HasColumnName("instructions");
        e.Property(x => x.CreatedAt)   .HasColumnName("created_at");
        e.Property(x => x.UpdatedAt)   .HasColumnName("updated_at");

        e.HasOne<Subject>().WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
    }
}
