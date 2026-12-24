using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class SubjectConfig : IEntityTypeConfiguration<Subject>
{
    public void Configure(EntityTypeBuilder<Subject> e)
    {
        e.ToTable("subjects", "public");
        e.HasKey(x => x.Id);
        e.Property(x => x.Type).IsRequired();

        // One subject per account. Sign-up relies on this: "on conflict (account_user_id)".
        e.HasIndex(x => x.AccountUserId).IsUnique();
        e.HasOne<User>().WithOne().HasForeignKey<Subject>(x => x.AccountUserId).OnDelete(DeleteBehavior.Cascade);
    }
}
