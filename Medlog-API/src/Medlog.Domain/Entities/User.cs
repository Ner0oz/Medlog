namespace Medlog.Domain.Entities;

public sealed class User
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; private set; } = DateTimeOffset.UtcNow;

    private User() { }
    public User(string email, string passwordHash)
    {
        Email = email.Trim().ToLowerInvariant();
        PasswordHash = passwordHash;
    }

    public void SetPasswordHash(string hash) => PasswordHash = hash;
}
