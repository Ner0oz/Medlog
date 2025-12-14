using MediatR;
using Medlog.Application.Health.DTOs;

namespace Medlog.Application.Health.Commands;

public sealed record UpsertSubjectMetricsCommand(
    Guid SubjectId,
    decimal? HeightCm,
    decimal? WeightKg,
    bool? HasDiabetes,
    bool? HasHighBp
) : IRequest<SubjectMetricsResponse>;
