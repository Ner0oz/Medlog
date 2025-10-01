using Medlog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Persistence;

public sealed class MedlogDbContext(DbContextOptions<MedlogDbContext> options) : DbContext(options)
{
    // موجودة سابقاً
    public DbSet<User>        Users        => Set<User>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();

    // جداول الدومين
    public DbSet<Medication>   Medications   => Set<Medication>();
    public DbSet<Schedule>     Schedules     => Set<Schedule>();
    public DbSet<ScheduleItem> ScheduleItems => Set<ScheduleItem>();
    public DbSet<Dose>         Doses         => Set<Dose>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        // Users
        b.Entity<User>(e =>
        {
            e.ToTable("users", "public");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnName("Id");
            e.Property(x => x.Email).HasColumnName("Email");
            e.Property(x => x.PasswordHash).HasColumnName("password_hash");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        // UserProfiles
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

        // Schedules
        b.Entity<Schedule>(e =>
        {
            e.ToTable("schedules", "public");
            e.HasKey(x => x.Id);

            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.SubjectId).HasColumnName("subject_id");
            e.Property(x => x.StartDate).HasColumnName("start_date");
            e.Property(x => x.EndDate).HasColumnName("end_date");
            e.Property(x => x.Timezone).HasColumnName("timezone");
            e.Property(x => x.Active).HasColumnName("active");

            // jsonb
            e.Property(x => x.RuleJson).HasColumnName("rule_json");

            e.Property(x => x.CreatedAt).HasColumnName("created_at");
            e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

            // Schedule.Items
            e.HasMany(s => s.Items)
             .WithOne(i => i.Schedule!)
             .HasForeignKey(i => i.ScheduleId);
        });

        // ScheduleItems
        b.Entity<ScheduleItem>(e =>
        {
            e.ToTable("schedule_items", "public");
            e.HasKey(x => x.Id);

            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.ScheduleId).HasColumnName("schedule_id");
            e.Property(x => x.MedicationId).HasColumnName("medication_id");
            e.Property(x => x.RuleJson).HasColumnName("rule_json");
            e.Property(x => x.StartDate).HasColumnName("start_date");
            e.Property(x => x.EndDate).HasColumnName("end_date");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
            e.Property(x => x.UpdatedAt).HasColumnName("updated_at");

            e.HasOne(i => i.Medication)
             .WithMany(m => m.ScheduleItems)
             .HasForeignKey(i => i.MedicationId);

            e.HasMany(i => i.Doses)
             .WithOne(d => d.ScheduleItem!)
             .HasForeignKey(d => d.ScheduleItemId);
        });

        // Medications
        b.Entity<Medication>(e =>
        {
            e.ToTable("medications", "public");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.SubjectId).HasColumnName("subject_id");
            e.Property(x => x.Name).HasColumnName("name");
            e.Property(x => x.Dosage).HasColumnName("dosage");
            e.Property(x => x.Instructions).HasColumnName("instructions");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
            e.Property(x => x.UpdatedAt).HasColumnName("updated_at");
        });

        // Doses (enum -> string)
        b.Entity<Dose>(e =>
        {
            e.ToTable("doses", "public");
            e.HasKey(x => x.Id);

            e.Property(x => x.Id).HasColumnName("id");
            e.Property(x => x.SubjectId).HasColumnName("subject_id");
            e.Property(x => x.ScheduleItemId).HasColumnName("schedule_item_id");
            e.Property(x => x.PlannedAt).HasColumnName("planned_at");

            e.Property(x => x.Status)
             .HasConversion<string>()
             .HasColumnName("status")
             .HasMaxLength(16);

            e.Property(x => x.TakenAt).HasColumnName("taken_at");
            e.Property(x => x.Note).HasColumnName("note");
            e.Property(x => x.CreatedAt).HasColumnName("created_at");
        });
    }
}
