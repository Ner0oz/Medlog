namespace Medlog.Domain.Abstractions.Repositories.Models;

public sealed record SubjectDisplay(Guid SubjectId, string Name, string? AvatarUrl);
