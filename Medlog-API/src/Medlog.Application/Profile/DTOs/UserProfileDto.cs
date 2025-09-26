namespace Medlog.Application.Profile.DTOs;

public sealed record UserProfileDto(
    Guid UserId,
    string? FirstName,
    string? LastName,
    DateOnly? Dob,
    string? Phone,
    DateTimeOffset UpdatedAt
);
