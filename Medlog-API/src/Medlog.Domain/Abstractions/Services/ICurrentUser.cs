namespace Medlog.Domain.Abstractions.Services;

public interface ICurrentUser
{
    bool IsAuthenticated { get; }
    Guid UserId { get; }
}
