using MediatR;
using Medlog.Application.Profile.DTOs;
using Medlog.Application.Profile.Queries;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Application.Profile.Handlers;

public sealed class GetProfileHandler : IRequestHandler<GetProfile, UserProfileDto?>
{
    private readonly IUserProfileRepository _profiles;
    private readonly ICurrentUser _current;

    public GetProfileHandler(IUserProfileRepository profiles, ICurrentUser current)
    {
        _profiles = profiles;
        _current  = current;
    }

    public async Task<UserProfileDto?> Handle(GetProfile request, CancellationToken ct)
    {
        if (!_current.IsAuthenticated || _current.UserId == Guid.Empty) return null;

        try
        {
            var p = await _profiles.GetAsync(_current.UserId, ct);
            DateOnly? dob = p.Dob.HasValue
                ? new DateOnly(p.Dob.Value.Year, p.Dob.Value.Month, p.Dob.Value.Day)
                : (DateOnly?)null;

            return new UserProfileDto(p.UserId, p.FirstName, p.LastName, dob, p.Phone, p.UpdatedAt);
        }
        catch (InvalidOperationException)
        {
            return null; // repo throws if not found
        }
    }
}
