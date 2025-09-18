using Microsoft.EntityFrameworkCore;
using Medlog.Domain.Entities;

namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext(DbContextOptions<MedlogDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    protected override void OnModelCreating(ModelBuilder b)
        => b.ApplyConfigurationsFromAssembly(typeof(MedlogDbContext).Assembly);
}
