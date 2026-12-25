using Medlog.Infrastructure.Persistence;
using Medlog.Infrastructure.Schedules;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Api;

/// <summary>Plans upcoming doses and deletes demo visitors whose time is up. Runs at start and then every hour.</summary>
public sealed class HourlyJob(IServiceScopeFactory scopes, ILogger<HourlyJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await DeleteExpiredDemosAsync(scope.ServiceProvider.GetRequiredService<MedlogDbContext>(), stoppingToken);
                await scope.ServiceProvider.GetRequiredService<ScheduleService>().TopUpDosesAsync(stoppingToken);
            }
            catch (Exception e) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogError(e, "The hourly job failed. The next run tries again.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    public static async Task<int> DeleteExpiredDemosAsync(MedlogDbContext db, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        // Schedules first: a medicine can't be deleted while a schedule uses it. The rest goes with the user.
        await db.Schedules
            .Where(s => db.Subjects.Any(p => p.Id == s.SubjectId && db.Users.Any(u => u.Id == p.AccountUserId && u.DemoExpiresAt < now)))
            .ExecuteDeleteAsync(ct);
        var deleted = await db.Users.Where(u => u.DemoExpiresAt < now).ExecuteDeleteAsync(ct);
        await transaction.CommitAsync(ct);
        return deleted;
    }
}
