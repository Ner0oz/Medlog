using System.Security.Claims;
using Medlog.Application.Clinic;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Clinic;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

/// <summary>Called by Mawid's server during a visit. The token says who the patient and the doctor are.</summary>
[ApiController]
[Route("api/v1/clinic")]
[Authorize(Policy = MedlogSignIn.ClinicPolicy)]
public sealed class ClinicController(ClinicService clinic, ICurrentUser patient, ILogger<ClinicController> logger) : ControllerBase
{
    private string Doctor => User.FindFirstValue(MedlogSignIn.DoctorClaim)!;

    [HttpGet("record")]
    public async Task<ActionResult<ClinicRecord>> GetRecord(CancellationToken ct)
    {
        logger.LogInformation("Record of user {UserId} opened during a visit", patient.UserId);
        return Ok(await clinic.GetRecordAsync(patient.UserId, ct));
    }

    /// <summary>409 means nothing was saved, and the reply lists what the doctor should look at first.</summary>
    [HttpPost("prescriptions")]
    [ProducesResponseType(typeof(PrescribeResult), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(PrescribeResult), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Prescribe([FromBody] PrescribeRequest request, CancellationToken ct)
    {
        var result = await clinic.PrescribeAsync(patient.UserId, Doctor, request, ct);
        return StatusCode(result.Saved ? StatusCodes.Status201Created : StatusCodes.Status409Conflict, result);
    }
}
