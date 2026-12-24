using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Interactions.DTOs;
using Medlog.Application.Interactions.Queries;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/interactions")]
[AllowAnonymous] // only drug names, nothing about a person
public sealed class InteractionsController(IMediator mediator) : ControllerBase
{
    // POST /api/v1/interactions/check
    [HttpPost("check")]
    public async Task<IActionResult> Check([FromBody] CheckInteractionsRequest body, CancellationToken ct)
    {
        if (body?.Names is null || body.Names.Count < 2)
            return BadRequest(new { error = "Provide at least two drug names." });

        var res = await mediator.Send(new CheckInteractions(body), ct);
        return Ok(res);
    }
}
