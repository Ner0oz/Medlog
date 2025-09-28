// Medlog.Api/Services/CurrentUser.cs
using System.Security.Claims;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Api.Services;

public sealed class CurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _http;
    private Guid _cached;      // Guid.Empty means "not set yet"
    private bool _resolved;

    public CurrentUser(IHttpContextAccessor http) => _http = http;

    public bool IsAuthenticated
    {
        get
        {
            EnsureResolved();
            return _cached != Guid.Empty;
        }
    }

    public Guid UserId
    {
        get
        {
            EnsureResolved();
            return _cached; // may be Guid.Empty if unauthenticated
        }
    }

    private void EnsureResolved()
    {
        if (_resolved) return;
        var u = _http.HttpContext?.User;
        var raw = u?.FindFirstValue(ClaimTypes.NameIdentifier)
               ?? u?.FindFirstValue("sub");

        _cached = Guid.TryParse(raw, out var g) ? g : Guid.Empty;
        _resolved = true;
    }
}
