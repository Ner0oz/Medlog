using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class SubjectLinkCodeConfig : IEntityTypeConfiguration<SubjectLinkCode>
{
    public void Configure(EntityTypeBuilder<SubjectLinkCode> e)
    {
        e.ToTable("subject_link_codes", "public");
        e.HasKey(x => x.Id);

        e.Property(x => x.Id).HasColumnName("id");
        e.Property(x => x.SubjectId).HasColumnName("subject_id");
        e.Property(x => x.EmailNorm).HasColumnName("email_norm");
        e.Property(x => x.CodeHash).HasColumnName("code_hash");
        e.Property(x => x.CreatedAt).HasColumnName("created_at");
        e.Property(x => x.ExpiresAt).HasColumnName("expires_at");
        e.Property(x => x.UsedAt).HasColumnName("used_at");
    }
}
