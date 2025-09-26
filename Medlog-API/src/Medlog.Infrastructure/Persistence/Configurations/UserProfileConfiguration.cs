using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class UserProfileConfiguration : IEntityTypeConfiguration<UserProfile>
{
    public void Configure(EntityTypeBuilder<UserProfile> b)
    {
        b.ToTable("user_profiles");
        b.HasKey(x => x.UserId);

        b.Property(x => x.UserId)   .HasColumnName("user_id");
        b.Property(x => x.FirstName).HasColumnName("first_name").HasMaxLength(100);
        b.Property(x => x.LastName) .HasColumnName("last_name").HasMaxLength(100);
        b.Property(x => x.Dob)      .HasColumnName("dob").HasColumnType("date");
        b.Property(x => x.Phone)    .HasColumnName("phone").HasMaxLength(24);
        b.Property(x => x.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz");
    }
}
