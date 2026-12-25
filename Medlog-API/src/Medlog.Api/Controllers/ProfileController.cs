using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Profile.DTOs;
using Medlog.Application.Profile.Handlers;
using Medlog.Application.Profile.Queries;

namespace Medlog.Api.Controllers;

[ApiController]
[Route("api/v1/profile")]
[Authorize]
public sealed class ProfileController(GetProfileHandler profile) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UserProfileDto?>> Get(CancellationToken ct)
    {
        var dto = await profile.Handle(new GetProfile(), ct); // handler reads current user via ICurrentUser
        return dto is null ? NotFound() : Ok(dto);
    }
}
