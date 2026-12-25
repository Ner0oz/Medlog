using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Api;

public static class DatabaseSetup
{
    /// <summary>
    /// Creates the tables and demo data on start, only when the settings ask for it.
    /// Never turn this on for the old Supabase database: its tables were made by hand (see docs/local-setup.md).
    /// </summary>
    public static async Task PrepareDatabaseAsync(this WebApplication app)
    {
        var migrate = app.Configuration.GetValue<bool>("Database:MigrateOnStart");
        var seed = app.Configuration.GetValue<bool>("Demo:Seed");
        if (!migrate && !seed) return;

        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<MedlogDbContext>();

        if (migrate)
        {
            await db.Database.MigrateAsync();

            // The migration creates an enum type, and Npgsql only learns the types when it first connects.
            await db.Database.OpenConnectionAsync();
            await ((NpgsqlConnection)db.Database.GetDbConnection()).ReloadTypesAsync();
            await db.Database.CloseConnectionAsync();
        }

        if (seed)
        {
            await DemoData.AddSampleInteractionsAsync(db);

            // Without a password there are no shared accounts. Use that on a public address.
            if (app.Configuration["Demo:Password"] is { Length: > 0 } password)
                await DemoData.SeedAccountsAsync(
                    scope.ServiceProvider, password, app.Configuration.GetValue<Guid?>("Demo:MawidPatientId"));
        }
    }
}
