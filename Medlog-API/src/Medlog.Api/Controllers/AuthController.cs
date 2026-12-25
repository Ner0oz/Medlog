using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Medlog.Api;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Application.Auth.Handlers;

[ApiController]
[Route("api/v1/auth")]
[AllowAnonymous]
[OwnAccountsOnly]
public sealed class AuthController(SignupHandler signup, LoginHandler login) : ControllerBase
{
    [HttpPost("signup")]
    [ProducesResponseType(typeof(AuthResponseWithProfile), StatusCodes.Status201Created)]
    public async Task<ActionResult<AuthResponseWithProfile>> Signup([FromBody] SignupRequest body, CancellationToken ct)
    {
        var result = await signup.Handle(new Signup(body), ct);
        return Created(string.Empty, result);
    }

    [HttpPost("login")]
    public Task<AuthResponse> Login([FromBody] LoginRequest body, CancellationToken ct)
        => login.Handle(new Login(body), ct);
}
