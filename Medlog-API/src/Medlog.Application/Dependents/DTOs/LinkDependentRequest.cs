namespace Medlog.Application.Dependents.DTOs;

public sealed class LinkDependentRequest
{
    public string Email { get; set; } = default!;
    public string Code  { get; set; } = default!;
    public string Relation { get; set; } = default!; // expected enum value: father/mother/...
}
