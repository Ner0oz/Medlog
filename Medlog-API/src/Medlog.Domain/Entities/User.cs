namespace Medlog.Domain.Entities;

public sealed class User
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string Email { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; private set; } = DateTimeOffset.UtcNow;


    /// <summary>The same person's account in Mawid, the clinic appointment system. Null when they don't use it.</summary>
    public Guid? MawidUserId { get; private set; }

    /// <summary>Set for a visitor trying the demo. The account and its data are deleted after this.</summary>
    public DateTimeOffset? DemoExpiresAt { get; private set; }

    private User() { }
    public User(string email, string passwordHash)
    {
        Email = email.Trim().ToLowerInvariant();
        PasswordHash = passwordHash;
    }

    /// <summary>
    /// An account for someone who signs in through Mawid. It has no password, so it can't be used to log in here.
    /// The placeholder email is random, so nobody can register it first.
    /// </summary>
    public static User FromMawid(Guid mawidUserId, DateTimeOffset? demoExpiresAt = null)
    {
        var user = new User($"{Guid.NewGuid():N}@mawid.invalid", "") { DemoExpiresAt = demoExpiresAt };
        user.LinkToMawid(mawidUserId);
        return user;
    }

    /// <summary>A made-up person for someone trying the app. Without a password nobody can log in to it.</summary>
    public static User ForDemo(DateTimeOffset expiresAt) => new($"{Guid.NewGuid():N}@demo.invalid", "") { DemoExpiresAt = expiresAt };

    public void LinkToMawid(Guid mawidUserId) => MawidUserId = mawidUserId;

    public void SetPasswordHash(string hash) => PasswordHash = hash;
}
