namespace Medlog.Domain.Abstractions.Repositories.Models;

public sealed record DependentRow(
    Guid Id,          // subjectId
    string Name,
    string Relation,  // canonical (father/mother/…/other)
    string? Avatar,   // nullable
    int Priority      // 0 for now (or extend if you add a column)
);
