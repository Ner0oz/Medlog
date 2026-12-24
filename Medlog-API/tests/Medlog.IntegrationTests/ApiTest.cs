using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Medlog.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;
using Xunit;

namespace Medlog.IntegrationTests;

public sealed record Person(string Email, Guid UserId, Guid SubjectId, string Token);

public sealed record QuickSchedule(Guid ScheduleId, Guid ScheduleItemId, Guid MedicationId, int GeneratedDoses);

public abstract class ApiTest(ApiFixture fixture) : IDisposable
{
    protected const string Password = "correct horse battery";

    protected static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    protected ApiFixture Fixture { get; } = fixture;

    protected HttpClient Client { get; } = fixture.Factory.CreateClient();

    protected static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    public void Dispose()
    {
        Client.Dispose();
        GC.SuppressFinalize(this);
    }

    protected async Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, object? body = null, string? token = null)
    {
        using var request = new HttpRequestMessage(method, $"/api/v1{path}");
        if (body is not null) request.Content = JsonContent.Create(body);
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await Client.SendAsync(request, Cancellation);
    }

    protected Task<HttpResponseMessage> PostAsync(string path, object? body, string? token = null) =>
        SendAsync(HttpMethod.Post, path, body, token);

    protected Task<HttpResponseMessage> GetAsync(string path, string? token = null) =>
        SendAsync(HttpMethod.Get, path, null, token);

    protected static async Task<JsonElement> ReadAsync(HttpResponseMessage response)
    {
        var body = await response.Content.ReadAsStringAsync(Cancellation);
        response.IsSuccessStatusCode.ShouldBeTrue($"{(int)response.StatusCode} {body}");
        return JsonDocument.Parse(body).RootElement;
    }

    protected static object SignupBody(string email) =>
        new { email, password = Password, firstName = "Test", lastName = "Person", dob = "1990-01-01", phone = "0500000000" };

    protected async Task<Person> SignUpAsync()
    {
        var email = $"{Guid.NewGuid():N}@example.com";
        var reply = await ReadAsync(await PostAsync("/auth/signup", SignupBody(email)));
        var token = reply.GetProperty("accessToken").GetString()!;
        var self = await ReadAsync(await GetAsync("/subjects/self", token));
        return new Person(email, reply.GetProperty("user").GetProperty("id").GetGuid(), self.GetProperty("id").GetGuid(), token);
    }

    protected static object QuickBody(Guid subjectId, string name = "Metformin") => new
    {
        subjectId,
        timezone = "Asia/Riyadh",
        medication = new { name, dosage = "500 mg" },
        rule = new { times = new[] { "08:00", "20:00" } },
    };

    protected async Task<QuickSchedule> AddMedicationAsync(Person person)
    {
        var reply = await PostAsync("/schedules/quick", QuickBody(person.SubjectId), person.Token);
        await ReadAsync(reply);
        return (await reply.Content.ReadFromJsonAsync<QuickSchedule>(Cancellation))!;
    }

    protected Task<HttpResponseMessage> GetDosesAsync(Guid subjectId, string token) =>
        PostAsync("/subjects/doses", new { subjectId, from = Today, to = Today.AddDays(20) }, token);

    protected async Task WithDatabaseAsync(Func<MedlogDbContext, Task> action)
    {
        await using var scope = Fixture.Factory.Services.CreateAsyncScope();
        await action(scope.ServiceProvider.GetRequiredService<MedlogDbContext>());
    }
}
