using Microsoft.EntityFrameworkCore;
using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore.Internal; // <-- make sure this is here

namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext(DbContextOptions<MedlogDbContext> options) : DbContext(options)
{
    // existing
    public DbSet<User>        Users        => Set<User>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>(); // <-- add this

    // added (no other changes)
    public DbSet<Medication>  Medications  => Set<Medication>();
    public DbSet<Schedule>    Schedules    => Set<Schedule>();
    public DbSet<Dose>        Doses        => Set<Dose>();
    public DbSet<SubjectMetrics> SubjectMetrics => Set<SubjectMetrics>();
    public DbSet<SubjectAccess> SubjectAccess => Set<SubjectAccess>();
    public DbSet<SubjectLinkCode> SubjectLinkCodes => Set<SubjectLinkCode>();
    public DbSet<Subject>     Subjects     => Set<Subject>();
    protected override void OnModelCreating(ModelBuilder b)
        => b.ApplyConfigurationsFromAssembly(typeof(MedlogDbContext).Assembly);
}
