using Medlog.Domain.Enums;
using Medlog.Infrastructure.Vitals;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Medlog.Application.Vitals.DTOs; // <-- ADD THIS LINE

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/vitals")]
[Authorize] 
[Produces("application/json")]
public sealed class VitalsController : ControllerBase
{
    // --- DTOs are now defined in Medlog.Application ---
    // (We removed the record definitions from here)

    private readonly VitalService _vitalService;

    public VitalsController(VitalService vitalService)
    {
        _vitalService = vitalService;
    }

    [HttpGet]
    [ProducesResponseType<IEnumerable<VitalDto>>(200)] // <-- This will now work
    [ProducesResponseType(401)]
    public async Task<IActionResult> GetMyVitals(CancellationToken ct)
    {
        // This line will now be valid
        var vitals = await _vitalService.GetMyVitalsAsync(ct);
        return Ok(vitals);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<VitalDto>(200)] // <-- This will now work
    [ProducesResponseType(401)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetVitalById(Guid id, CancellationToken ct)
    {
        // This line will now be valid
        var vital = await _vitalService.GetVitalByIdAsync(id, ct);
        return vital == null ? NotFound() : Ok(vital);
    }

    [HttpPost]
    [ProducesResponseType<VitalDto>(201)] // <-- This will now work
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    public async Task<IActionResult> CreateVital([FromBody] CreateVitalDto createDto, CancellationToken ct) // <-- This will now work
    {
        // This line will now be valid
        var newVital = await _vitalService.CreateVitalAsync(createDto, ct);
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

