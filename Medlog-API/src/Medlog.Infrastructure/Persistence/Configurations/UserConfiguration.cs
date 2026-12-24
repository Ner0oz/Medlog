using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        // Table is lower-case "users"
        b.ToTable("users");

        b.HasKey(x => x.Id);

        // Exact column names per your schema
        b.Property(x => x.Id)           .HasColumnName("Id");               // PascalCase
        b.Property(x => x.Email)        .HasColumnName("Email")             .HasMaxLength(256).IsRequired(); // PascalCase
        b.Property(x => x.PasswordHash) .HasColumnName("password_hash")     .HasMaxLength(256).IsRequired(); // snake_case
        b.Property(x => x.CreatedAt)    .HasColumnName("created_at");       // snake_case

        // Optional but recommended: unique index on Email
        b.HasIndex(x => x.Email).IsUnique();
        b.HasIndex(x => x.MawidUserId).IsUnique();
        b.HasIndex(x => x.DemoExpiresAt).HasFilter("demo_expires_at IS NOT NULL");
    }
}
