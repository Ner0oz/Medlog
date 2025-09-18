using MediatR;
using Medlog.Application.Profile.DTOs;

namespace Medlog.Application.Profile.Queries;

public sealed record GetProfile(Guid UserId) : IRequest<ProfileDto>;
