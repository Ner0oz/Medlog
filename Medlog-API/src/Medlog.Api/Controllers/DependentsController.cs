using Medlog.Application.Dependents.DTOs;
using Medlog.Domain.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("dependents")]
[Authorize]
public sealed class DependentsController : ControllerBase
{
    private readonly IDependentsService _svc;
    public DependentsController(IDependentsService svc) => _svc = svc;

    [HttpPost("link")]
    public async Task<IActionResult> Link([FromBody] LinkDependentRequest req, CancellationToken ct)
    {
        try
        {
            var res = await _svc.LinkAsync(req.Email, req.Code, req.Relation, ct);
            return Ok(new { subjectId = res.SubjectId, name = res.Name, relation = res.Relation, avatar = res.Avatar });
        }
        catch (ArgumentException ex)       { return BadRequest(new { error = ex.Message }); }
        catch (InvalidOperationException ex){ return BadRequest(new { error = ex.Message }); }
    }

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var list = await _svc.ListAsync(ct);
        var shaped = list.Select(x => new DependentListItemResponse
        {
            Id = x.Id, Name = x.Name, Relation = x.Relation, Avatar = x.Avatar, Priority = x.Priority
        });
        return Ok(shaped);
    }

    [HttpDelete("{subjectId:guid}")]
    public async Task<IActionResult> Remove(Guid subjectId, CancellationToken ct)
    {
        try
        {
            await _svc.RemoveAsync(subjectId, ct);
            return NoContent();
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (InvalidOperationException ex) { return BadRequest(new { error = ex.Message }); }
    }
}
