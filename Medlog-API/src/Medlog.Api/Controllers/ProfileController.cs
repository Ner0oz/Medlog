using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Profile.DTOs;
using Medlog.Application.Profile.Queries;
using Medlog.Application.Profile.Commands;

[ApiController]
[Route("api/v1/profile")]
[Authorize]
public sealed class ProfileController(IMediator mediator) : ControllerBase
{
    Guid CurrentUserId => Guid.Parse(
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? User.FindFirstValue(ClaimTypes.Name)
        ?? throw new UnauthorizedAccessException());

    [HttpGet]
    public Task<ProfileDto> Get() => mediator.Send(new GetProfile(CurrentUserId));

    [HttpPut]
    public Task<ProfileDto> Update([FromBody] UpdateProfileRequest body)
        => mediator.Send(new UpdateProfile(CurrentUserId, body));
}
