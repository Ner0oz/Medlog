namespace Medlog.Domain.Entities;

public sealed class UserProfile
{
    public Guid UserId { get; private set; }
    public string? FirstName { get; private set; }
    public string? LastName  { get; private set; }
    public DateTime? Dob     { get; private set; }
    public string? Phone     { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; } = DateTimeOffset.UtcNow;

    // mapped to public.user_profiles.avatar_url (nullable)
    public string? AvatarUrl { get; private set; }

    private UserProfile() { }
    public UserProfile(Guid userId) => UserId = userId;

    public void Update(string? firstName, string? lastName, DateTime? dob, string? phone)
    {
        FirstName = string.IsNullOrWhiteSpace(firstName) ? null : firstName.Trim();
        LastName  = string.IsNullOrWhiteSpace(lastName)  ? null : lastName.Trim();
        Dob       = dob;
        Phone     = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
        Touch();
    }

    public void SetAvatar(string path)
    {
        if (string.IsNullOrWhiteSpace(path))
            throw new ArgumentException("Avatar path is required.", nameof(path));

        AvatarUrl = path.Trim();
        Touch();
    }

    public void ClearAvatar()
    {
        AvatarUrl = null;
        Touch();
    }

    private void Touch() => UpdatedAt = DateTimeOffset.UtcNow;

    // Domain.Entities/UserProfile.cs
public void SetAvatarUrl(string? path)
{
    AvatarUrl = string.IsNullOrWhiteSpace(path) ? null : path.Trim();
    UpdatedAt = DateTimeOffset.UtcNow;
}

}
