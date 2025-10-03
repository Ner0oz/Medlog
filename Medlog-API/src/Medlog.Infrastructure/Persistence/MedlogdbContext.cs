using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext : DbContext
{
    public MedlogDbContext(DbContextOptions<MedlogDbContext> options) : base(options) { }

    // ====== keep existing sets ======
    public DbSet<User>        Users        => Set<User>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();

    // ====== new medicine/scheduling sets ======
    public DbSet<Medication>   Medications   => Set<Medication>();
    public DbSet<Schedule>     Schedules     => Set<Schedule>();
    public DbSet<ScheduleItem> ScheduleItems => Set<ScheduleItem>();
    public DbSet<Dose>         Doses         => Set<Dose>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
     
        // --------------------------------------------
        // Users (inline mapping – كما كانت عندك)
        // --------------------------------------------
        b.Entity<User>(e =>
        {
            e.ToTable("users", "public");
            e.HasKey(x => x.Id);

            e.Property(x => x.Id)          .HasColumnName("Id");
            e.Property(x => x.Email)       .HasColumnName("Email");
            e.Property(x => x.PasswordHash).HasColumnName("password_hash");
            e.Property(x => x.CreatedAt)   .HasColumnName("created_at");
        });

        // --------------------------------------------
        // UserProfiles (inline mapping – كما كانت عندك)
        // --------------------------------------------
        b.Entity<UserProfile>(e =>
        {
            e.ToTable("user_profiles", "public");
            e.HasKey(x => x.UserId);

            e.Property(x => x.UserId)   .HasColumnName("user_id");
            e.Property(x => x.FirstName).HasColumnName("first_name");
            e.Property(x => x.LastName) .HasColumnName("last_name");
            e.Property(x => x.Dob)      .HasColumnName("dob");
            e.Property(x => x.Phone)    .HasColumnName("phone");
            e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

            e.HasOne<User>()
             .WithOne()
             .HasForeignKey<UserProfile>(p => p.UserId);
        });

        // --------------------------------------------
        // باقي الجداول تُقرأ من ملفات Configurations
        // (DoseConfig, ScheduleConfig, ScheduleItemConfig, MedicationConfig ...)
        // لتفادي تكرار الخرائط وحدوث تعارض.
        // --------------------------------------------
        b.ApplyConfigurationsFromAssembly(typeof(MedlogDbContext).Assembly);
    }
}
