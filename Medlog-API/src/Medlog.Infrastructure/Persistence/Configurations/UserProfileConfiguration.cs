using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class UserProfileConfiguration : IEntityTypeConfiguration<UserProfile>
{
    public void Configure(EntityTypeBuilder<UserProfile> e)
    {
        e.ToTable("user_profiles");
        e.HasKey(x => x.UserId);
        e.Property(x => x.FirstName).HasMaxLength(120);
        e.Property(x => x.LastName).HasMaxLength(120);
        e.Property(x => x.Phone).HasMaxLength(32);
        e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

        e.HasOne<User>()
         .WithOne()
         .HasForeignKey<UserProfile>(x => x.UserId)
         .OnDelete(DeleteBehavior.Cascade);

        e.HasIndex(x => x.Phone).IsUnique();
    }
}
