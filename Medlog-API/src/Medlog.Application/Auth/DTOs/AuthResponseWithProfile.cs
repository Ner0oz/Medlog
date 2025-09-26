using Medlog.Application.Profile.DTOs;

namespace Medlog.Application.Auth.DTOs;

public sealed record AuthResponseWithProfile(
    string AccessToken,
    AuthUser User,
    UserProfileDto Profile
);
