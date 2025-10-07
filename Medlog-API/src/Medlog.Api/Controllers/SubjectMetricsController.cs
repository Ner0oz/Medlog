using Medlog.Application.Health.DTOs;
using Medlog.Domain.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("subjects/{subjectId:guid}/metrics")]
[Authorize]
public sealed class SubjectMetricsController : ControllerBase
{
    private readonly ISubjectMetricsService _svc;
    public SubjectMetricsController(ISubjectMetricsService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(Guid subjectId, CancellationToken ct)
    {
        try
        {
            var m = await _svc.GetAsync(subjectId, ct);
            if (m is null)
                return Ok(new { subjectId, heightCm = (decimal?)null, weightKg = (decimal?)null });

            var dto = new SubjectMetricsResponse
            {
                SubjectId = m.SubjectId,
                HeightCm  = m.HeightCm,
                WeightKg  = m.WeightKg,
                UpdatedAt = m.UpdatedAt
            };
            return Ok(dto);
        }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    [HttpPut]
    public async Task<IActionResult> Upsert(Guid subjectId, [FromBody] UpsertSubjectMetricsDto body, CancellationToken ct)
    {
        try
        {
            var m = await _svc.UpsertAsync(subjectId, body.HeightCm, body.WeightKg, ct);
            var dto = new SubjectMetricsResponse
            {
                SubjectId = m.SubjectId,
                HeightCm  = m.HeightCm,
                WeightKg  = m.WeightKg,
                UpdatedAt = m.UpdatedAt
            };
            return Ok(dto);
        }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (ArgumentException ex)        { return BadRequest(new { error = ex.Message }); }
    }
}
