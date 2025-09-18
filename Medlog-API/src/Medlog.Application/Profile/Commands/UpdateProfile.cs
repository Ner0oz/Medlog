using MediatR;
using Medlog.Application.Profile.DTOs;

namespace Medlog.Application.Profile.Commands;

public sealed record UpdateProfile(Guid UserId, UpdateProfileRequest Body) : IRequest<ProfileDto>;
