using MediatR;
using Medlog.Application.Auth.DTOs;
namespace Medlog.Application.Auth.Commands;
public sealed record Login(LoginRequest Body) : IRequest<AuthResponse>;
