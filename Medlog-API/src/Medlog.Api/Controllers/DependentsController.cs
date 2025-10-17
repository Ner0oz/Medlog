using Medlog.Domain.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/dependents")]
[Authorize]
public sealed class DependentsController : ControllerBase
{
    private readonly IDependentsService _svc;
    public DependentsController(IDependentsService svc) => _svc = svc;

    // POST /api/v1/dependents/link-codes
    [HttpPost("link-codes")]
    public async Task<IActionResult> CreateLinkCode([FromBody] CreateLinkCodeRequest req, CancellationToken ct)
    {
        var res = await _svc.CreateLinkCodeAsync(
            req.TtlMinutes <= 0 ? 30 : req.TtlMinutes,
            ct
        );
        return Ok(new { code = res.Code, expiresAt = res.ExpiresAt });
    }

    // POST /api/v1/dependents/link
    [HttpPost("link")]
    public async Task<IActionResult> Link([FromBody] LinkDependentRequest req, CancellationToken ct)
    {
        var res = await _svc.LinkAsync(req.Code, req.Relation, ct);
        return Ok(res);
    }

    // GET /api/v1/dependents
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
        => Ok(await _svc.ListAsync(ct));

    // DELETE /api/v1/dependents/{subjectId}
    [HttpDelete("{subjectId:guid}")]
    public async Task<IActionResult> Remove(Guid subjectId, CancellationToken ct)
    {
        await _svc.RemoveAsync(subjectId, ct);
        return NoContent();
    }
}

public sealed class CreateLinkCodeRequest
{
    public int TtlMinutes { get; set; } = 30;
}

public sealed class LinkDependentRequest
{
    public string Code { get; set; } = default!;
    public string Relation { get; set; } = default!; // canonical (self/father/.../other)
}
