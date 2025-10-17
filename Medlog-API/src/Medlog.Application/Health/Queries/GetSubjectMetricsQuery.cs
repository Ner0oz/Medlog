using MediatR;
using Medlog.Application.Health.DTOs;

namespace Medlog.Application.Health.Queries;

public sealed record GetSubjectMetricsQuery(Guid SubjectId) : IRequest<SubjectMetricsResponse?>;
