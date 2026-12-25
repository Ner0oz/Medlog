using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Health.DTOs;
using Medlog.Application.Health.Handlers;
using Medlog.Application.Health.Queries;
using Medlog.Application.Health.Commands;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/subjects/{subjectId:guid}/metrics")]
[Authorize]
public sealed class SubjectMetricsController : ControllerBase
{
    private readonly GetSubjectMetricsHandler _get;
    private readonly UpsertSubjectMetricsHandler _upsert;

    public SubjectMetricsController(GetSubjectMetricsHandler get, UpsertSubjectMetricsHandler upsert)
    {
        _get = get;
        _upsert = upsert;
    }

    [HttpGet]
    public async Task<ActionResult<SubjectMetricsResponse?>> Get(Guid subjectId, CancellationToken ct)
    {
        var res = await _get.Handle(new GetSubjectMetricsQuery(subjectId), ct);
        return Ok(res); // null => 200 with null, adjust to 404 if you prefer
    }

    public sealed class PutRequest
    {
        public decimal? HeightCm { get; set; }
        public decimal? WeightKg { get; set; }
        public bool? HasDiabetes { get; set; }
        public bool? HasHighBp { get; set; }
    }

    [HttpPut]
    public async Task<ActionResult<SubjectMetricsResponse>> Put(Guid subjectId, [FromBody] PutRequest body, CancellationToken ct)
    {
        var res = await _upsert.Handle(new UpsertSubjectMetricsCommand(subjectId, body.HeightCm, body.WeightKg, body.HasDiabetes, body.HasHighBp), ct);
        return Ok(res);
    }
}
