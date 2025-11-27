using MediatR;
using Medlog.Application.Interactions.Queries;
using Medlog.Domain.Abstractions.Services;

namespace Medlog.Application.Interactions.Handlers;

public sealed class CheckInteractionsHandler(IInteractionService service)
    : IRequestHandler<CheckInteractions, CheckInteractionsResponse>
{
    public System.Threading.Tasks.Task<CheckInteractionsResponse> Handle(
        CheckInteractions request,
        System.Threading.CancellationToken ct)
        => service.CheckAsync(request.Body.Names, ct);
}
