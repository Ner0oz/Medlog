// Domain/Entities/UserProfile.cs
namespace Medlog.Domain.Entities;

public sealed class UserProfile
{
    public Guid UserId { get; private set; }
    public string? FirstName { get; private set; }
    public string? LastName  { get; private set; }

    // Prefer DateOnly? for a DATE column
    public DateOnly? Dob     { get; private set; }

    public string? Phone     { get; private set; }

    // Keep this as DateTimeOffset for timestamptz
    public DateTimeOffset UpdatedAt { get; private set; } = DateTimeOffset.UtcNow;

    public string? AvatarUrl { get; private set; }

    private UserProfile() { }
    public UserProfile(Guid userId) => UserId = userId;

    public void Update(string? firstName, string? lastName, DateOnly? dob, string? phone)
    {
        FirstName = string.IsNullOrWhiteSpace(firstName) ? null : firstName.Trim();
        LastName  = string.IsNullOrWhiteSpace(lastName)  ? null : lastName.Trim();
        Dob       = dob;
        Phone     = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    public void SetAvatar(string? url)
    {
        AvatarUrl = string.IsNullOrWhiteSpace(url) ? null : url;
        UpdatedAt = DateTimeOffset.UtcNow; // <- always UTC
    }
}
