using System.Net;
using Medlog.Api;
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
