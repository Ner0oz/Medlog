namespace Medlog.Application.Auth.DTOs;

public sealed record SignupRequest(
    string Email,
    string Password,
    string FirstName,
    string LastName,
    DateOnly Dob,   // client sends "YYYY-MM-DD"
    string Phone
);
