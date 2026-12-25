using System.Net;
using System.Net.Http.Json;
using Medlog.Api;
using Microsoft.AspNetCore.Hosting;
using Shouldly;
using Xunit;

namespace Medlog.IntegrationTests;

public sealed class AccountTests(ApiFixture fixture) : ApiTest(fixture)
{
    [Fact]
    public async Task A_new_user_can_log_in_and_read_their_profile()
    {
        var person = await SignUpAsync();
        var login = await ReadAsync(await PostAsync("/auth/login", new { email = person.Email.ToUpperInvariant(), password = Password }));

        var profile = await ReadAsync(await GetAsync("/profile", login.GetProperty("accessToken").GetString()));
        profile.GetProperty("firstName").GetString().ShouldBe("Test");
        profile.GetProperty("phone").GetString().ShouldBe("+966500000000");
    }

    [Fact]
    public async Task A_wrong_password_and_an_unknown_email_get_the_same_reply()
    {
        var person = await SignUpAsync();
        var wrongPassword = await PostAsync("/auth/login", new { email = person.Email, password = "not the password" });
        var unknownEmail = await PostAsync("/auth/login", new { email = "nobody@example.com", password = Password });

        wrongPassword.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        unknownEmail.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        var body = await wrongPassword.Content.ReadAsStringAsync(Cancellation);
        body.ShouldBe(await unknownEmail.Content.ReadAsStringAsync(Cancellation));
        body.ShouldContain("\"error\"");
        body.ShouldNotContain("stack");
    }

    [Fact]
    public async Task An_email_can_only_be_registered_once()
    {
        var person = await SignUpAsync();
        (await PostAsync("/auth/signup", SignupBody(person.Email))).StatusCode.ShouldBe(HttpStatusCode.Conflict);
    }

    [Theory]
    [InlineData("")]
    [InlineData("too-short")]
    public async Task The_api_does_not_start_without_a_strong_signing_key(string key)
    {
        await using var factory = Fixture.CreateFactory(key);
        Should.Throw<InvalidOperationException>(() => factory.Server).Message.ShouldContain("Jwt:Key");
    }

    [Fact]
    public async Task Sign_up_and_login_can_be_switched_off()
    {
        await using var factory = Fixture.Factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Enabled", "false"));
        using var client = factory.CreateClient();
        (await client.PostAsJsonAsync("/api/v1/auth/signup", SignupBody("new@example.com"), Cancellation)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await client.PostAsJsonAsync("/api/v1/auth/login", new { email = DemoData.PatientEmail, password = ApiFixture.DemoPassword }, Cancellation))
            .StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Health_is_open_to_everyone() =>
        (await Client.GetStringAsync("/health", Cancellation)).ShouldBe("Healthy");

    [Fact]
    public async Task The_demo_patient_has_medications_and_readings()
    {
        var login = await ReadAsync(await PostAsync("/auth/login", new { email = DemoData.PatientEmail, password = ApiFixture.DemoPassword }));
        var token = login.GetProperty("accessToken").GetString()!;
        var subjectId = (await ReadAsync(await GetAsync("/subjects/self", token))).GetProperty("id").GetGuid();

        (await ReadAsync(await PostAsync("/subjects/medications/summary", new { subjectId }, token)))
            .GetProperty("current").GetArrayLength().ShouldBe(2);
        (await ReadAsync(await GetAsync("/vitals", token))).GetArrayLength().ShouldBe(28);
    }
}
