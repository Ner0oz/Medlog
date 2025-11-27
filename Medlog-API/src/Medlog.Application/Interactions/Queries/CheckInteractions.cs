using MediatR;
using Medlog.Application.Interactions.DTOs;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Application.Interactions.Queries;

public sealed record CheckInteractions(CheckInteractionsRequest Body)
    : IRequest<CheckInteractionsResponse>;
