namespace Medlog.Application.Profile.DTOs;

public sealed record ProfileDto(string? FirstName, string? LastName, DateTime? Dob, string? Phone);
public sealed record UpdateProfileRequest(string? FirstName, string? LastName, DateTime? Dob, string? Phone);
