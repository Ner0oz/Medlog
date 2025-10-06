// src/Medlog.Infrastructure/Persistence/MedlogDbContext.cs
using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext : DbContext
{
    public MedlogDbContext(DbContextOptions<MedlogDbContext> options) : base(options) { }

    // ====== DbSets ======
    public DbSet<User>        Users        => Set<User>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();

    public DbSet<Medication>   Medications   => Set<Medication>();
    public DbSet<Schedule>     Schedules     => Set<Schedule>();
    public DbSet<ScheduleItem> ScheduleItems => Set<ScheduleItem>();
    public DbSet<Dose>         Doses         => Set<Dose>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        // ─────────────────────────────────────────────────────────
        // Users (inline mapping – كما كانت)
        // ─────────────────────────────────────────────────────────
        b.Entity<User>(e =>
        {
            e.ToTable("users", "public");
            e.HasKey(x => x.Id);

            e.Property(x => x.Id)           .HasColumnName("id");
            e.Property(x => x.Email)        .HasColumnName("email");
            e.Property(x => x.PasswordHash) .HasColumnName("password_hash");
            e.Property(x => x.CreatedAt)    .HasColumnName("created_at");
        });

        // ─────────────────────────────────────────────────────────
        // UserProfiles (inline mapping – كما كانت)
        // ─────────────────────────────────────────────────────────
        b.Entity<UserProfile>(e =>
        {
            e.ToTable("user_profiles", "public");
            e.HasKey(x => x.UserId);

            e.Property(x => x.UserId)    .HasColumnName("user_id");
            e.Property(x => x.FirstName) .HasColumnName("first_name");
            e.Property(x => x.LastName)  .HasColumnName("last_name");
            e.Property(x => x.Dob)       .HasColumnName("dob");
            e.Property(x => x.Phone)     .HasColumnName("phone");
            e.Property(x => x.UpdatedAt) .HasColumnName("updated_at");

            e.HasOne<User>()
             .WithOne()
             .HasForeignKey<UserProfile>(p => p.UserId);
        });

        // ─────────────────────────────────────────────────────────
        // باقي الجداول تُقرأ من ملفات Configurations فقط
        // (DoseConfig, ScheduleConfig, ScheduleItemConfig, MedicationConfig, ...)
        // مهم: لا نعرّف أي علاقة إضافية هنا لتجنّب تكرار/تعارض الخرائط.
        // ─────────────────────────────────────────────────────────
        b.ApplyConfigurationsFromAssembly(typeof(MedlogDbContext).Assembly);

        // 🛡 Defensive: إزالة أي shadow property باسم "ScheduleId" على كيان Schedule
        var scheduleEntity = b.Entity<Schedule>().Metadata;
        var maybeShadow = scheduleEntity.FindProperty("ScheduleId");
        if (maybeShadow is not null)
        {
            scheduleEntity.RemoveProperty(maybeShadow);
        }
    }
}
