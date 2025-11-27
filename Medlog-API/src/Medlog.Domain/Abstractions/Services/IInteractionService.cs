using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace Medlog.Domain.Abstractions.Services;

public interface IInteractionService
{
    Task<CheckInteractionsResponse> CheckAsync(IReadOnlyList<string> names, CancellationToken ct);
}

public sealed record CheckInteractionsResponse(
    List<InteractionResultDto> Results,
    List<string> NotFound
);

public sealed record InteractionResultDto(
    string A,
    string B,
    string Severity,
    string? Summary,
    bool Found   // <-- add this
);
