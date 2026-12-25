using Medlog.Application.Auth.DTOs;
using Medlog.Domain.Abstractions.Security;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Demo;
using Medlog.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Api.Controllers;

/// <summary>
/// Lets a visitor try the phone app without signing up. Each gets their own made-up patient and father,
/// so visitors never see each other's changes. HourlyJob deletes both a day later.
/// </summary>
[ApiController]
[Route("api/v1/demo")]
[AllowAnonymous]
public sealed class DemoController(
    IConfiguration configuration, MedlogDbContext db, SampleRecord samples, ITokenService tokens) : ControllerBase
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(24);

    private const int MaximumAccounts = 1000;

    [HttpPost("sessions")]
    [EnableRateLimiting(DemoRateLimit.Policy)]
    public async Task<ActionResult<AuthResponse>> Create(CancellationToken ct)
    {
        if (!configuration.GetValue<bool>("Demo:Sessions")) return NotFound();

        var now = DateTimeOffset.UtcNow;
        if (await db.Users.CountAsync(u => u.DemoExpiresAt > now, ct) >= MaximumAccounts)
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { error = "Too many people are trying the demo. Come back later." });

        var expiresAt = now + Lifetime;
        // The sample data is part of the same transaction, so nobody sees a half-filled record.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var (patient, patientRecord) = AddPerson("سارة", new DateOnly(1990, 4, 12));
        var (_, fatherRecord) = AddPerson("أحمد", new DateOnly(1960, 9, 3));
        db.SubjectAccess.Add(new SubjectAccess(patient.Id, fatherRecord.Id, "editor", "father"));
        await db.SaveChangesAsync(ct);
        await samples.AddAsync(patientRecord.Id, ct);
        await samples.AddAsync(fatherRecord.Id, ct, shift: 6);
        await transaction.CommitAsync(ct);

        return Ok(new AuthResponse(
            tokens.CreateAccessToken(patient.Id, patient.Email, expiresAt), new AuthUser(patient.Id, patient.Email)));

        (User, Subject) AddPerson(string firstName, DateOnly dob)
        {
            var user = Medlog.Domain.Entities.User.ForDemo(expiresAt);
            var profile = new UserProfile(user.Id);
            profile.Update(firstName, "تجربة", dob, null);
            var subject = new Subject(Guid.NewGuid(), user.Id);
            db.AddRange(user, profile, subject, new SubjectAccess(user.Id, subject.Id, "editor", "self"));
            return (user, subject);
        }
    }
}
