namespace Medlog.Domain.Entities;

public sealed class UserProfile
{
    public Guid UserId { get; private set; }
    public string? FirstName { get; private set; }
    public string? LastName  { get; private set; }
    public DateTime? Dob     { get; private set; }
    public string? Phone     { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; } = DateTimeOffset.UtcNow;

    private UserProfile() { }
    public UserProfile(Guid userId) => UserId = userId;

    public void Update(string? firstName, string? lastName, DateTime? dob, string? phone)
    {
        FirstName = string.IsNullOrWhiteSpace(firstName) ? null : firstName.Trim();
        LastName  = string.IsNullOrWhiteSpace(lastName)  ? null : lastName.Trim();
        Dob       = dob;
        Phone     = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}
