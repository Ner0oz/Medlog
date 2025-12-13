using Medlog.Domain.Enums;
using Medlog.Infrastructure.Vitals;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Medlog.Application.Vitals.DTOs;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/vitals")]
[Authorize]
[Produces("application/json")]
public sealed class VitalsController : ControllerBase
{
    private readonly VitalService _vitalService;

    public VitalsController(VitalService vitalService)
    {
        _vitalService = vitalService;
    }

    // ✅ Make GET subject-aware via optional query param
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<VitalDto>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> GetVitals([FromQuery] Guid? subjectId, CancellationToken ct)
    {
        // VitalService will enforce that the user can access this subject (self or managed dependent).
        var vitals = await _vitalService.GetVitalsAsync(subjectId, ct);
        return Ok(vitals);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(VitalDto), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetVitalById(Guid id, CancellationToken ct)
    {
        var vital = await _vitalService.GetVitalByIdAsync(id, ct);
        return vital == null ? NotFound() : Ok(vital);
    }

    // ✅ Accept optional subjectId in query for POST too
    [HttpPost]
    [ProducesResponseType(typeof(VitalDto), 201)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> CreateVital(
        [FromBody] CreateVitalDto createDto,
        [FromQuery] Guid? subjectId,
        CancellationToken ct)
    {
        var newVital = await _vitalService.CreateVitalAsync(createDto, subjectId, ct);
        return CreatedAtAction(nameof(GetVitalById), new { id = newVital.Id }, newVital);
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> DeleteVital(Guid id, CancellationToken ct)
    {
        var success = await _vitalService.DeleteVitalAsync(id, ct);
        return success ? NoContent() : NotFound();
    }
}
