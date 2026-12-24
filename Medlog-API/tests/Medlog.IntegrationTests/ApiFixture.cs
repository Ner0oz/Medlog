using Medlog.IntegrationTests;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.PostgreSql;
using Xunit;

[assembly: AssemblyFixture(typeof(ApiFixture))]

namespace Medlog.IntegrationTests;

/// <summary>
/// One PostgreSQL container and one running API for all tests. The API builds its own tables and demo data,
/// as it does in Docker. Tests sign up their own users, so they never touch each other's data.
/// </summary>
public sealed class ApiFixture : IAsyncLifetime
{
    public const string DemoPassword = "demo-password-for-tests";
    public const string MawidKey = "test-only-key-shared-with-mawid-0123456789";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public WebApplicationFactory<Program> Factory { get; private set; } = null!;

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync(TestContext.Current.CancellationToken);
        Factory = CreateFactory("test-only-signing-key-that-is-long-enough");
        _ = Factory.Server; // start now, so a broken start fails here
    }

    public WebApplicationFactory<Program> CreateFactory(string jwtKey) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseSetting("ConnectionStrings:Default", _postgres.GetConnectionString());
            builder.UseSetting("Jwt:Key", jwtKey);
            builder.UseSetting("Mawid:SigningKey", MawidKey);
            builder.UseSetting("Database:MigrateOnStart", "true");
            builder.UseSetting("Demo:Seed", "true");
            builder.UseSetting("Demo:Password", DemoPassword);
        });

    public async ValueTask DisposeAsync()
    {
        if (Factory is not null) await Factory.DisposeAsync();
        await _postgres.DisposeAsync();
    }
}
