using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Medlog.Infrastructure.Persistence.Configurations;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> e)
    {
        e.ToTable("users");
        e.HasKey(x => x.Id);
        e.Property(x => x.Email).IsRequired().HasMaxLength(255);
        e.Property(x => x.PasswordHash).IsRequired().HasMaxLength(255).HasColumnName("password_hash");
        e.Property(x => x.CreatedAt).IsRequired().HasColumnName("created_at");
        e.HasIndex(x => x.Email).IsUnique();
    }
}
