using System.Net;
using Medlog.Api;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Shouldly;
using Xunit;

namespace Medlog.IntegrationTests;

public sealed class DemoSessionTests(ApiFixture fixture) : ApiTest(fixture)
{
    // As on the public demo: no sign-up or login, only demo visitors.
    private WebApplicationFactory<Program> CreateDemoHost() => Fixture.Factory.WithWebHostBuilder(b =>
    {
        b.UseSetting("Demo:Sessions", "true");
        b.UseSetting("Accounts:Enabled", "false");
        b.UseSetting("Proxy:ClientIpHeader", "X-Test-Visitor");
    });

    private static async Task<HttpResponseMessage> StartAsync(HttpClient client, string visitor)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/demo/sessions");
        request.Headers.Add("X-Test-Visitor", visitor);
        return await client.SendAsync(request, Cancellation);
    }

    [Fact]
    public async Task Demo_sessions_are_off_unless_switched_on() =>
        (await PostAsync("/demo/sessions", null)).StatusCode.ShouldBe(HttpStatusCode.NotFound);

    [Fact]
    public async Task Visitors_get_their_own_records_until_the_demo_ends()
    {
        await using var host = CreateDemoHost();
        using var client = host.CreateClient();
        var first = await ReadAsync(await StartAsync(client, "one"));
        var second = await ReadAsync(await StartAsync(client, "two"));
        var (firstToken, secondToken) = (first.GetProperty("accessToken").GetString()!, second.GetProperty("accessToken").GetString()!);

        new JsonWebToken(firstToken).ValidTo.ShouldBe(DateTime.UtcNow.AddHours(24), TimeSpan.FromMinutes(1));
        var self = await SubjectAsync(firstToken);
        (await SubjectAsync(secondToken)).ShouldNotBe(self);
        (await GetAsync($"/vitals?subjectId={self}", secondToken)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);

        var father = (await ReadAsync(await GetAsync("/dependents", firstToken))).EnumerateArray().ShouldHaveSingleItem();
        father.GetProperty("relation").GetString().ShouldBe("father");
        foreach (var subjectId in new[] { self, father.GetProperty("id").GetGuid() })
        {
            (await ReadAsync(await GetAsync($"/vitals?subjectId={subjectId}", firstToken))).GetArrayLength().ShouldBe(28);
            // The visitor changes things too, and none of it may stop the clean-up.
            await ReadAsync(await PostAsync("/schedules/quick", QuickBody(subjectId, "Aspirin"), firstToken));
        }

        var userIds = new[] { first, second }.Select(r => r.GetProperty("user").GetProperty("id").GetGuid()).ToArray();
        await WithDatabaseAsync(async db =>
        {
            var subjects = await db.SubjectAccess.Where(a => userIds.Contains(a.UserId)).Select(a => a.SubjectId).ToListAsync(Cancellation);
            var owners = db.Users.Where(u => db.Subjects.Any(s => s.AccountUserId == u.Id && subjects.Contains(s.Id)));
            (await owners.CountAsync(Cancellation)).ShouldBe(4);
            await owners.ExecuteUpdateAsync(u => u.SetProperty(x => x.DemoExpiresAt, DateTimeOffset.UtcNow.AddMinutes(-1)), Cancellation);

            await HourlyJob.DeleteExpiredDemosAsync(db, Cancellation);

            (await db.Subjects.AnyAsync(s => subjects.Contains(s.Id), Cancellation)).ShouldBeFalse();
            (await db.Medications.AnyAsync(m => subjects.Contains(m.SubjectId), Cancellation)).ShouldBeFalse();
        });
    }

    [Fact]
    public async Task One_visitor_cannot_start_many_demos()
    {
        await using var host = CreateDemoHost();
        using var client = host.CreateClient();
        for (var i = 0; i < 5; i++) (await StartAsync(client, "eager")).StatusCode.ShouldBe(HttpStatusCode.OK);

        (await StartAsync(client, "eager")).StatusCode.ShouldBe(HttpStatusCode.TooManyRequests);
        (await StartAsync(client, "someone else")).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    private async Task<Guid> SubjectAsync(string token) =>
        (await ReadAsync(await GetAsync("/subjects/self", token))).GetProperty("id").GetGuid();
}
