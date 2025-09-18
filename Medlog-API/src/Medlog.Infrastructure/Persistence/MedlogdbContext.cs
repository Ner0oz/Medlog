using Microsoft.EntityFrameworkCore;
using Medlog.Domain.Entities; // <-- make sure this is here

namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext(DbContextOptions<MedlogDbContext> options) : DbContext(options)
{
    public DbSet<User>        Users        => Set<User>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>(); // <-- add this

    protected override void OnModelCreating(ModelBuilder b)
        => b.ApplyConfigurationsFromAssembly(typeof(MedlogDbContext).Assembly);
}
