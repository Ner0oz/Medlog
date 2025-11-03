// src/Medlog.Infrastructure/Persistence/MedlogDbContext.cs
using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Npgsql.EntityFrameworkCore.PostgreSQL; // ✅
using Microsoft.EntityFrameworkCore.Internal; // <-- make sure this is here
using Medlog.Domain.Enums; // <-- ADD THIS


namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext : DbContext
{
    public MedlogDbContext(DbContextOptions<MedlogDbContext> options) : base(options) { }

    // added (no other changes)
    public DbSet<User> Users => Set<User>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();
    public DbSet<Medication> Medications => Set<Medication>();
    public DbSet<Schedule> Schedules => Set<Schedule>();
    public DbSet<Dose> Doses => Set<Dose>();
    public DbSet<SubjectMetrics> SubjectMetrics => Set<SubjectMetrics>();
    public DbSet<SubjectAccess> SubjectAccess => Set<SubjectAccess>();
    public DbSet<SubjectLinkCode> SubjectLinkCodes => Set<SubjectLinkCode>();
    public DbSet<ScheduleItem> ScheduleItems => Set<ScheduleItem>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<Vital> Vitals => Set<Vital>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        b.Entity<User>(e =>
        {
            e.ToTable("users", "public");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.Email).HasColumnName("email");
            e.Property(x => x.PasswordHash).HasColumnName("password_hash");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        b.Entity<UserProfile>(e =>
        {
            e.ToTable("user_profiles", "public");
            e.HasKey(x => x.UserId);
            e.Property(x => x.UserId).HasColumnName("user_id");
            e.Property(x => x.FirstName).HasColumnName("first_name");
            e.Property(x => x.LastName).HasColumnName("last_name");
            e.Property(x => x.Dob).HasColumnName("dob");
            e.Property(x => x.Phone).HasColumnName("phone");
            e.Property(x => x.UpdatedAt).HasColumnName("updated_at");
            e.HasOne<User>().WithOne().HasForeignKey<UserProfile>(p => p.UserId);
        });

        // ✅ أخبر EF أن هناك enum PostgreSQL باسم dose_status
        b.HasPostgresEnum<DoseStatus>("public", "dose_status");
        
        // ✅ This tells EF about your NEW enum for Vitals
        b.HasPostgresEnum<VitalType>("public", "vital_type");


        b.ApplyConfigurationsFromAssembly(typeof(MedlogDbContext).Assembly);

        // إزالة أي shadow property قديم
        var scheduleEntity = b.Entity<Schedule>().Metadata;
        var maybeShadow = scheduleEntity.FindProperty("ScheduleId");
        if (maybeShadow is not null) scheduleEntity.RemoveProperty(maybeShadow);
    }
}
