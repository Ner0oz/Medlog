using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Medlog.Domain.Entities;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class SubjectAccessConfig : IEntityTypeConfiguration<SubjectAccess>
{
    public void Configure(EntityTypeBuilder<SubjectAccess> e)
    {
        e.ToTable("subject_access");
        e.HasKey(x => new { x.SubjectId, x.UserId });
        e.Property(x => x.Role).IsRequired();         // 'viewer' | 'editor' | 'owner'
        e.Property(x => x.Relationship).IsRequired(); // 'self', 'father', ...
        e.HasIndex(x => x.SubjectId)
         .HasDatabaseName("subject_access_one_self")
         .IsUnique()
         .HasFilter("relationship = 'self'");

        e.HasOne<Subject>().WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
        e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
