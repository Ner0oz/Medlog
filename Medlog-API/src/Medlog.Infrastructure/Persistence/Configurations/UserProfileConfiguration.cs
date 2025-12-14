// Infrastructure/Persistence/Configurations/UserProfileConfig.cs
using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class UserProfileConfig : IEntityTypeConfiguration<UserProfile>
{
    public void Configure(EntityTypeBuilder<UserProfile> e)
    {
        e.ToTable("user_profiles", "public");
        e.HasKey(x => x.UserId);

        e.Property(x => x.UserId).HasColumnName("user_id");

        e.Property(x => x.FirstName).HasColumnName("first_name");
        e.Property(x => x.LastName).HasColumnName("last_name");

        // Dob is DATE in the DB
        e.Property(x => x.Dob)
            .HasColumnName("dob")
            .HasColumnType("date");

        e.Property(x => x.Phone).HasColumnName("phone");

        // Force timestamptz and keep it as DateTimeOffset in .NET
        e.Property(x => x.UpdatedAt)
            .HasColumnName("updated_at")
            .HasColumnType("timestamp with time zone");

        e.Property(x => x.AvatarUrl).HasColumnName("avatar_url");
    }
}
