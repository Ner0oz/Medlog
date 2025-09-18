using MediatR;
using Microsoft.AspNetCore.Mvc;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(IMediator mediator) : ControllerBase
{
    [HttpPost("signup")]
    public Task<AuthResponse> Signup([FromBody] SignupRequest body)
        => mediator.Send(new Signup(body));

    [HttpPost("login")]
    public Task<AuthResponse> Login([FromBody] LoginRequest body)
        => mediator.Send(new Login(body));
}
