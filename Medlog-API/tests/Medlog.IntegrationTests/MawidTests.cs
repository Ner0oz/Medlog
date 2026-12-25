using System.Net;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Medlog.Api;
using Medlog.Infrastructure.Schedules;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Shouldly;
using Xunit;

namespace Medlog.IntegrationTests;

public sealed class MawidTests(ApiFixture fixture) : ApiTest(fixture)
{
    private readonly Guid _mawidId = Guid.NewGuid();

    private static string Token(
        Guid mawidId, string audience, string? doctor = null, string key = ApiFixture.MawidKey, string issuer = "mawid-api", int minutes = 5,
        DateTimeOffset? demoExpires = null)
    {
        var claims = new List<Claim> { new("sub", mawidId.ToString()), new("name", "Noura Al Test") };
        if (doctor is not null) claims.Add(new Claim("doctor", doctor));
        if (demoExpires is { } demo) claims.Add(new Claim("demo_expires", $"{demo.ToUnixTimeSeconds()}"));
        var expires = DateTime.UtcNow.AddMinutes(minutes);
        return new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = issuer, Audience = audience, Subject = new ClaimsIdentity(claims),
            NotBefore = expires.AddMinutes(-5), IssuedAt = expires.AddMinutes(-5), Expires = expires,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256),
        });
    }

    private string Patient => Token(_mawidId, "medlog");

    private string Visit => Token(_mawidId, "medlog-visit", "Dr Huda");

    private static object Prescription(string name, bool acceptWarnings = false, int? days = 5, params string[] times) => new
    {
        name, dosage = "1 tablet", instructions = "After food", times = times.Length > 0 ? times : ["08:00", "20:00"], days, acceptWarnings,
    };

    private Task<HttpResponseMessage> PrescribeAsync(object body) => PostAsync("/clinic/prescriptions", body, Visit);

    private async Task<Guid> GetSubjectIdAsync() =>
        (await ReadAsync(await GetAsync("/subjects/self", Patient))).GetProperty("id").GetGuid();

    private async Task<List<DateTimeOffset>> GetDoseTimesAsync()
    {
        var subjectId = await GetSubjectIdAsync();
        var reply = await PostAsync("/subjects/doses", new { subjectId, from = Today, to = Today.AddDays(120) }, Patient);
        return (await ReadAsync(reply)).EnumerateArray().Select(d => d.GetProperty("plannedAt").GetDateTimeOffset()).ToList();
    }

    [Fact]
    public async Task A_mawid_patient_gets_one_record_even_when_the_first_requests_arrive_together()
    {
        var replies = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => GetSubjectIdAsync()));

        replies.Distinct().Count().ShouldBe(1);
        await WithDatabaseAsync(async db => (await db.Users.CountAsync(u => u.MawidUserId == _mawidId, Cancellation)).ShouldBe(1));
        (await ReadAsync(await GetAsync("/profile", Patient))).GetProperty("firstName").GetString().ShouldBe("Noura");
    }

    [Fact]
    public async Task Tokens_that_mawid_did_not_make_for_this_are_refused()
    {
        foreach (var (name, token) in new Dictionary<string, string>
        {
            ["wrong key"] = Token(_mawidId, "medlog", key: "another-signing-key-that-is-long-enough"),
            ["wrong issuer"] = Token(_mawidId, "medlog", issuer: "someone-else"),
            ["wrong audience"] = Token(_mawidId, "mawid-clients"),
            ["expired"] = Token(_mawidId, "medlog", minutes: -2),
        })
        {
            (await GetAsync("/subjects/self", token)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized, name);
        }
    }

    [Fact]
    public async Task Each_kind_of_token_only_opens_its_own_endpoints()
    {
        var own = await SignUpAsync();

        (await GetAsync("/clinic/record", Patient)).IsSuccessStatusCode.ShouldBeFalse();
        (await GetAsync("/clinic/record", own.Token)).IsSuccessStatusCode.ShouldBeFalse();
        (await GetAsync("/clinic/record", Token(_mawidId, "medlog-visit"))).StatusCode.ShouldBe(HttpStatusCode.Forbidden); // names no doctor
        (await GetAsync("/subjects/self", Visit)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await GetAsync("/clinic/record", Visit)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Without_a_mawid_key_nothing_from_mawid_is_accepted()
    {
        await using var factory = Fixture.Factory.WithWebHostBuilder(b => b.UseSetting("Mawid:SigningKey", ""));
        using var client = factory.CreateClient();
        foreach (var (path, token) in new[] { ("subjects/self", Patient), ("clinic/record", Visit) })
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/{path}");
            request.Headers.Authorization = new("Bearer", token);
            (await client.SendAsync(request, Cancellation)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized, path);
        }
    }

    [Fact]
    public async Task Both_keys_must_be_different()
    {
        await using var factory = Fixture.CreateFactory(ApiFixture.MawidKey);
        Should.Throw<InvalidOperationException>(() => factory.Server).Message.ShouldContain("must differ");
    }

    [Fact]
    public async Task The_doctor_sees_medicines_and_readings_newest_first()
    {
        foreach (var (type, value, daysAgo) in new[] { ("BloodPressure", 120, 2), ("BloodPressure", 135, 1), ("BloodSugar", 110, 1) })
        {
            await ReadAsync(await PostAsync("/vitals", new { type, value1 = value, unit = "x", recordedAt = DateTime.UtcNow.AddDays(-daysAgo) }, Patient));
        }

        await ReadAsync(await PostAsync("/schedules/quick", QuickBody(await GetSubjectIdAsync()), Patient));

        var record = await ReadAsync(await GetAsync("/clinic/record", Visit));
        record.GetProperty("name").GetString().ShouldBe("Noura Al Test");
        record.GetProperty("bloodPressure").EnumerateArray().Select(r => r.GetProperty("value1").GetInt32()).ShouldBe([135, 120]);
        record.GetProperty("bloodSugar").GetArrayLength().ShouldBe(1);
        var medicine = record.GetProperty("medications").EnumerateArray().ShouldHaveSingleItem();
        medicine.GetProperty("name").GetString().ShouldBe("Metformin");
        medicine.GetProperty("times").EnumerateArray().Select(t => t.GetString()).ShouldBe(["08:00", "20:00"]);
    }

    [Fact]
    public async Task A_prescription_reaches_the_patients_calendar_and_stops_on_time()
    {
        var result = await PrescribeAsync(Prescription("Metformin"));
        result.StatusCode.ShouldBe(HttpStatusCode.Created);

        // Two a day for five days, minus any already due today.
        var doses = await GetDoseTimesAsync();
        doses.Count.ShouldBeInRange(8, 10);
        doses.Count.ShouldBe((await ReadAsync(result)).GetProperty("doses").GetInt32());
        doses.ShouldAllBe(d => d > DateTimeOffset.UtcNow.AddMinutes(-1));
        var riyadhToday = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));
        doses.Max(d => DateOnly.FromDateTime(d.UtcDateTime.AddHours(3))).ShouldBe(riyadhToday.AddDays(4));

        var summary = await ReadAsync(await PostAsync("/subjects/medications/summary", new { subjectId = await GetSubjectIdAsync() }, Patient));
        summary.GetProperty("current")[0].GetProperty("prescribedBy").GetString().ShouldBe("Dr Huda");
    }

    [Fact]
    public async Task Changing_a_prescription_replaces_the_upcoming_doses()
    {
        await ReadAsync(await PrescribeAsync(Prescription("Metformin", days: 30)));
        await ReadAsync(await PrescribeAsync(Prescription("Metformin", false, 3, "12:00")));

        var doses = await GetDoseTimesAsync();
        doses.Count.ShouldBeInRange(2, 3);
        doses.ShouldAllBe(d => d.UtcDateTime.Hour == 9); // 12:00 in Riyadh
    }

    [Fact]
    public async Task A_clash_is_not_saved_until_the_doctor_accepts_it()
    {
        await ReadAsync(await PrescribeAsync(Prescription("Warfarin", days: null)));

        var refused = await PrescribeAsync(Prescription("Aspirin"));
        refused.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        var warning = JsonDocument.Parse(await refused.Content.ReadAsStringAsync(Cancellation)).RootElement
            .GetProperty("warnings").EnumerateArray().ShouldHaveSingleItem();
        warning.GetProperty("with").GetString().ShouldBe("Warfarin");
        warning.GetProperty("severity").GetString().ShouldBe("high");
        (await ReadAsync(await GetAsync("/clinic/record", Visit))).GetProperty("medications").GetArrayLength().ShouldBe(1);

        (await PrescribeAsync(Prescription("Aspirin", acceptWarnings: true))).StatusCode.ShouldBe(HttpStatusCode.Created);
        (await ReadAsync(await GetAsync("/clinic/record", Visit))).GetProperty("medications").GetArrayLength().ShouldBe(2);
    }

    [Fact]
    public async Task A_medicine_that_cannot_be_checked_also_needs_a_yes()
    {
        await ReadAsync(await PrescribeAsync(Prescription("Warfarin")));

        var refused = await PrescribeAsync(Prescription("Madeupicillin"));
        refused.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        JsonDocument.Parse(await refused.Content.ReadAsStringAsync(Cancellation)).RootElement
            .GetProperty("notChecked").EnumerateArray().ShouldHaveSingleItem().GetString().ShouldBe("Madeupicillin");
    }

    [Fact]
    public async Task A_demo_visitor_starts_with_sample_data_and_is_deleted_when_time_is_up()
    {
        var visit = Token(_mawidId, "medlog-visit", "Dr Huda", demoExpires: DateTimeOffset.UtcNow.AddHours(1));
        var records = await Task.WhenAll(Enumerable.Range(0, 4).Select(async _ => await ReadAsync(await GetAsync("/clinic/record", visit))));
        foreach (var record in records)
        {
            record.GetProperty("medications").GetArrayLength().ShouldBe(2);
            record.GetProperty("bloodPressure").GetArrayLength().ShouldBe(14);
        }

        var other = await SignUpAsync();
        await WithDatabaseAsync(async db =>
        {
            await db.Users.Where(u => u.MawidUserId == _mawidId).ExecuteUpdateAsync(
                u => u.SetProperty(x => x.DemoExpiresAt, DateTimeOffset.UtcNow.AddMinutes(-1)), Cancellation);
            await HourlyJob.DeleteExpiredDemosAsync(db, Cancellation);
            (await db.Users.AnyAsync(u => u.MawidUserId == _mawidId, Cancellation)).ShouldBeFalse();
        });
        (await GetAsync("/profile", other.Token)).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Ongoing_medicines_keep_getting_doses_and_finished_ones_do_not()
    {
        await ReadAsync(await PrescribeAsync(Prescription("Metformin", days: null)));
        await ReadAsync(await PrescribeAsync(Prescription("Paracetamol", acceptWarnings: true, days: 3)));
        var before = await GetDoseTimesAsync();

        await WithDatabaseAsync(async db =>
        {
            // As if ten days had passed without any doses being planned.
            var limit = DateTimeOffset.UtcNow.AddDays(4);
            await db.Doses.Where(d => d.PlannedAt > limit && d.ScheduleItem!.Medication!.PrescribedBy != null
                && db.Users.Any(u => u.MawidUserId == _mawidId && db.Subjects.Any(s => s.Id == d.SubjectId && s.AccountUserId == u.Id)))
                .ExecuteDeleteAsync(Cancellation);
        });
        (await GetDoseTimesAsync()).Count.ShouldBeLessThan(before.Count);

        await using var scope = Fixture.Factory.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<ScheduleService>().TopUpDosesAsync(Cancellation);
        (await GetDoseTimesAsync()).ShouldBe(before);
    }

    [Fact]
    public async Task Bad_prescriptions_are_refused()
    {
        foreach (var body in new[]
        {
            Prescription(" "), Prescription("Metformin", days: 0), Prescription("Metformin", days: 91),
            Prescription("Metformin", false, 5, "8am"), Prescription("Metformin", false, 5, "08:00", "08:00"),
        })
        {
            (await PrescribeAsync(body)).StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        }
    }
}
