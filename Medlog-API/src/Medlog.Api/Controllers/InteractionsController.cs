using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Interactions.DTOs;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/interactions")]
[AllowAnonymous] // only drug names, nothing about a person
public sealed class InteractionsController(IInteractionService interactions) : ControllerBase
{
    // POST /api/v1/interactions/check
    [HttpPost("check")]
    public async Task<IActionResult> Check([FromBody] CheckInteractionsRequest body, CancellationToken ct)
    {
        if (body?.Names is null || body.Names.Count < 2)
            return BadRequest(new { error = "Provide at least two drug names." });

        var res = await interactions.CheckAsync(body.Names, ct);
        return Ok(res);
    }
}
