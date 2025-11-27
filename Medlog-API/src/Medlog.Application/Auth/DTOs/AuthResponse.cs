namespace Medlog.Application.Auth.DTOs;
public sealed record AuthUser(Guid Id, string Email);
public sealed record AuthResponse(string AccessToken, AuthUser User);
