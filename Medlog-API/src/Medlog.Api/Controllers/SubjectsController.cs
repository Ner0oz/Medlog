// Medlog.Api/Controllers/SubjectsController.cs
using Medlog.Domain.Abstractions.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/v1/subjects")]
[Authorize]
public sealed class SubjectsController : ControllerBase
{
    private readonly ICurrentUser _current;
    private readonly ISubjectReadService _subjects; // or your repo/service that can fetch the 'self' subject

    public SubjectsController(ICurrentUser current, ISubjectReadService subjects)
    {
        _current = current;
        _subjects = subjects;
    }

    [HttpGet("self")]
    public async Task<IActionResult> GetSelf(CancellationToken ct)
    {
        var subjectId = await _subjects.GetSelfSubjectIdAsync(_current.UserId, ct);
        if (subjectId == Guid.Empty) return NotFound(new { error = "Self subject not found" });
        return Ok(new { id = subjectId });
    }
}
