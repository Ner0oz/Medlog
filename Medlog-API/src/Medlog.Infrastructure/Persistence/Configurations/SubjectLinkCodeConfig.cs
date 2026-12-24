using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class SubjectLinkCodeConfig : IEntityTypeConfiguration<SubjectLinkCode>
{
    public void Configure(EntityTypeBuilder<SubjectLinkCode> b)
    {
        b.ToTable("subject_link_codes", "public");

        b.HasKey(x => x.Id);
        b.Property(x => x.Id).HasDefaultValueSql("gen_random_uuid()");
        b.HasIndex(x => x.CodeHash).IsUnique();

        b.Property(x => x.SubjectId).HasColumnName("subject_id");

        b.Property(x => x.CodeHash)
            .HasColumnName("code_hash")
            .IsRequired();

        b.Property(x => x.Salt)
            .HasColumnName("salt")
            .IsRequired();

        b.Property(x => x.CreatedAt).HasColumnName("created_at");
        b.Property(x => x.ExpiresAt).HasColumnName("expires_at");
        b.Property(x => x.ConsumedAt).HasColumnName("consumed_at");

        b.Property(x => x.UsesMax).HasColumnName("uses_max");
        b.Property(x => x.UsesCount).HasColumnName("uses_count");

        // optional nav
        b.HasOne(x => x.Subject)
         .WithMany()
         .HasForeignKey(x => x.SubjectId);
    }
}
