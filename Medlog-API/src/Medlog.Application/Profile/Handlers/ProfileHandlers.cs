using MediatR;
using Medlog.Application.Profile.DTOs;
using Medlog.Application.Profile.Queries;
using Medlog.Application.Profile.Commands;
using Medlog.Domain.Abstractions.Repositories;

namespace Medlog.Application.Profile;

public sealed class GetProfileHandler(IUserProfileRepository repo)
  : IRequestHandler<GetProfile, ProfileDto>
{
    public async Task<ProfileDto> Handle(GetProfile req, CancellationToken ct)
    {
        var p = await repo.GetOrCreateAsync(req.UserId, ct);
        return new ProfileDto(p.FirstName, p.LastName, p.Dob, p.Phone);
    }
}

public sealed class UpdateProfileHandler(IUserProfileRepository repo)
  : IRequestHandler<UpdateProfile, ProfileDto>
{
    public async Task<ProfileDto> Handle(UpdateProfile req, CancellationToken ct)
    {
        var p = await repo.GetOrCreateAsync(req.UserId, ct);
        p.Update(req.Body.FirstName, req.Body.LastName, req.Body.Dob, req.Body.Phone);
        await repo.UpdateAsync(p, ct);
        return new ProfileDto(p.FirstName, p.LastName, p.Dob, p.Phone);
    }
}
