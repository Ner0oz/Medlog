using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;

[ApiController]
[Route("api/v1/auth")]
[AllowAnonymous]
public sealed class AuthController(IMediator mediator) : ControllerBase
{
    [HttpPost("signup")]
    [ProducesResponseType(typeof(AuthResponseWithProfile), StatusCodes.Status201Created)]
    public async Task<ActionResult<AuthResponseWithProfile>> Signup([FromBody] SignupRequest body)
    {
        var result = await mediator.Send(new Signup(body));
        return Created(string.Empty, result);
    }

    [HttpPost("login")]
    public Task<AuthResponse> Login([FromBody] LoginRequest body)
        => mediator.Send(new Login(body));
}
