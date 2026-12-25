using System.Net;
using Medlog.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;
using Xunit;

namespace Medlog.IntegrationTests;

public sealed class AccessTests(ApiFixture fixture) : ApiTest(fixture)
{
    private static object Vital => new { type = "BloodSugar", value1 = 110, unit = "mg/dL", recordedAt = DateTime.UtcNow };

    [Fact]
    public async Task Every_endpoint_except_sign_in_and_the_interaction_checker_needs_a_user()
    {
        var endpoints = Fixture.Factory.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(e => e.Metadata.GetMetadata<ControllerActionDescriptor>() is not null)
            .ToList();

        endpoints.Where(e => e.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(e => e.RoutePattern.RawText)
            .ShouldBe(["api/v1/auth/signup", "api/v1/auth/login", "api/v1/demo/sessions", "api/v1/interactions/check"], ignoreOrder: true);

        var checkedCount = 0;
        foreach (var endpoint in endpoints.Where(e => e.Metadata.GetMetadata<IAllowAnonymous>() is null))
        {
            var path = "/" + endpoint.RoutePattern.RawText!
                .Replace("{subjectId:guid}", $"{Guid.NewGuid()}").Replace("{id:guid}", $"{Guid.NewGuid()}");
            var method = endpoint.Metadata.GetMetadata<HttpMethodMetadata>()!.HttpMethods.Single();
            using var request = new HttpRequestMessage(new HttpMethod(method), path);
            (await Client.SendAsync(request, Cancellation)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized, $"{method} {path}");
            checkedCount++;
        }

        checkedCount.ShouldBeGreaterThan(20);
    }

    [Fact]
    public async Task A_stranger_cannot_read_or_add_anything_for_another_person()
    {
        var (patient, stranger) = (await SignUpAsync(), await SignUpAsync());
        await AddMedicationAsync(patient);
        var id = patient.SubjectId;

        var attempts = new Dictionary<string, HttpResponseMessage>
        {
            ["summary"] = await PostAsync("/subjects/medications/summary", new { subjectId = id }, stranger.Token),
            ["medications"] = await PostAsync("/subjects/medications", new { subjectId = id }, stranger.Token),
            ["doses"] = await GetDosesAsync(id, stranger.Token),
            ["reminders"] = await PostAsync("/subjects/reminders", new { subjectId = id, date = Today }, stranger.Token),
            ["add medication"] = await PostAsync("/schedules/quick", QuickBody(id), stranger.Token),
            ["add schedule"] = await PostAsync("/schedules/schedules",
                new { subjectId = id, startDate = Today, timezone = "Asia/Riyadh" }, stranger.Token),
            ["read vitals"] = await GetAsync($"/vitals?subjectId={id}", stranger.Token),
            ["add vital"] = await PostAsync($"/vitals?subjectId={id}", Vital, stranger.Token),
            ["read metrics"] = await GetAsync($"/subjects/{id}/metrics", stranger.Token),
            ["change metrics"] = await SendAsync(HttpMethod.Put, $"/subjects/{id}/metrics", new { heightCm = 170 }, stranger.Token),
            ["picture"] = await GetAsync($"/avatars/{id}/url", stranger.Token),
        };

        foreach (var (name, reply) in attempts) reply.StatusCode.ShouldBe(HttpStatusCode.Forbidden, name);
    }

    [Fact]
    public async Task A_person_can_read_and_change_their_own_medications()
    {
        var patient = await SignUpAsync();
        (await AddMedicationAsync(patient)).GeneratedDoses.ShouldBe(30); // twice a day, today plus 14 days

        var summary = await ReadAsync(await PostAsync(
            "/subjects/medications/summary", new { subjectId = patient.SubjectId }, patient.Token));
        summary.GetProperty("current")[0].GetProperty("name").GetString().ShouldBe("Metformin");

        var doses = await ReadAsync(await GetDosesAsync(patient.SubjectId, patient.Token));
        doses.GetArrayLength().ShouldBe(30);
        (await PostAsync("/schedules/doses/status", new { id = doses[0].GetProperty("id").GetGuid(), status = "taken" }, patient.Token))
            .StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await ReadAsync(await GetDosesAsync(patient.SubjectId, patient.Token)))[0]
            .GetProperty("status").GetString().ShouldBe("taken");
    }

    [Fact]
    public async Task A_stranger_cannot_mark_another_persons_dose()
    {
        var (patient, stranger) = (await SignUpAsync(), await SignUpAsync());
        await AddMedicationAsync(patient);
        var dose = (await ReadAsync(await GetDosesAsync(patient.SubjectId, patient.Token)))[0].GetProperty("id").GetGuid();

        (await PostAsync("/schedules/doses/status", new { id = dose, status = "skipped" }, stranger.Token))
            .StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await ReadAsync(await GetDosesAsync(patient.SubjectId, patient.Token)))[0]
            .GetProperty("status").GetString().ShouldBe("pending");
    }

    [Fact]
    public async Task Schedule_items_cannot_mix_two_people()
    {
        var (patient, stranger) = (await SignUpAsync(), await SignUpAsync());
        var (theirs, own) = (await AddMedicationAsync(patient), await AddMedicationAsync(stranger));

        foreach (var (scheduleId, medicationId, expected) in new[]
        {
            (theirs.ScheduleId, theirs.MedicationId, HttpStatusCode.NotFound),
            (own.ScheduleId, theirs.MedicationId, HttpStatusCode.NotFound),
            (theirs.ScheduleId, own.MedicationId, HttpStatusCode.NotFound),
            (own.ScheduleId, own.MedicationId, HttpStatusCode.OK),
        })
        {
            (await PostAsync("/schedules/items", new { scheduleId, medicationId }, stranger.Token)).StatusCode.ShouldBe(expected);
        }
    }

    [Fact]
    public async Task The_schedule_list_only_shows_people_the_user_can_see()
    {
        var (patient, stranger) = (await SignUpAsync(), await SignUpAsync());
        await AddMedicationAsync(patient);

        (await ReadAsync(await PostAsync("/schedules/list", null, stranger.Token))).GetArrayLength().ShouldBe(0);
        var own = await ReadAsync(await PostAsync("/schedules/list", null, patient.Token));
        own.GetArrayLength().ShouldBe(1);
        own[0].GetProperty("subjectId").GetGuid().ShouldBe(patient.SubjectId);
    }

    [Fact]
    public async Task A_relative_gets_access_with_a_code_and_loses_it_when_unlinked()
    {
        var (patient, relative) = (await SignUpAsync(), await SignUpAsync());
        await AddMedicationAsync(patient);
        var code = (await ReadAsync(await PostAsync("/dependents/link-codes", new { ttlMinutes = 5 }, patient.Token)))
            .GetProperty("code").GetString();

        await ReadAsync(await PostAsync("/dependents/link", new { code, relation = "father" }, relative.Token));
        await ReadAsync(await GetDosesAsync(patient.SubjectId, relative.Token));
        await ReadAsync(await PostAsync("/schedules/quick", QuickBody(patient.SubjectId, "Aspirin"), relative.Token));

        var reused = await PostAsync("/dependents/link", new { code, relation = "father" }, (await SignUpAsync()).Token);
        reused.StatusCode.ShouldBe(HttpStatusCode.BadRequest);

        (await SendAsync(HttpMethod.Delete, $"/dependents/{patient.SubjectId}", null, relative.Token))
            .StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await GetDosesAsync(patient.SubjectId, relative.Token)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Someone_with_view_access_can_read_but_not_change()
    {
        var (patient, viewer) = (await SignUpAsync(), await SignUpAsync());
        await AddMedicationAsync(patient);
        var vital = (await ReadAsync(await PostAsync("/vitals", Vital, patient.Token))).GetProperty("id").GetGuid();
        await WithDatabaseAsync(async db =>
        {
            db.SubjectAccess.Add(new SubjectAccess(viewer.UserId, patient.SubjectId, "viewer", "other"));
            await db.SaveChangesAsync(Cancellation);
        });

        await ReadAsync(await GetDosesAsync(patient.SubjectId, viewer.Token));
        (await ReadAsync(await GetAsync($"/vitals?subjectId={patient.SubjectId}", viewer.Token))).GetArrayLength().ShouldBe(1);

        (await PostAsync("/schedules/quick", QuickBody(patient.SubjectId), viewer.Token)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await PostAsync($"/vitals?subjectId={patient.SubjectId}", Vital, viewer.Token)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await SendAsync(HttpMethod.Delete, $"/vitals/{vital}", null, viewer.Token)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Pictures_can_only_be_saved_in_the_persons_own_folder()
    {
        var (patient, other) = (await SignUpAsync(), await SignUpAsync());

        foreach (var path in new[] { $"{other.SubjectId}/a.jpg", $"{patient.SubjectId}/..", $"{patient.SubjectId}/../{other.SubjectId}/a.jpg", "a.jpg" })
        {
            (await SendAsync(HttpMethod.Patch, $"/avatars/{patient.SubjectId}", new { path }, patient.Token))
                .StatusCode.ShouldBe(HttpStatusCode.BadRequest, path);
            (await SendAsync(HttpMethod.Put, $"/avatars/upload?subjectId={patient.SubjectId}&path={Uri.EscapeDataString(path)}", new { }, patient.Token))
                .StatusCode.ShouldBe(HttpStatusCode.BadRequest, path);
        }

        // Allowed, but the tests have no picture storage.
        (await SendAsync(HttpMethod.Put, $"/avatars/upload?subjectId={patient.SubjectId}&path={patient.SubjectId}/a.jpg", new { }, patient.Token))
            .StatusCode.ShouldBe(HttpStatusCode.ServiceUnavailable);
    }
}
