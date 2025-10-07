using FluentValidation;
using Medlog.Application.Health.DTOs;

public sealed class UpsertSubjectMetricsValidator : AbstractValidator<UpsertSubjectMetricsDto>
{
    public UpsertSubjectMetricsValidator()
    {
        RuleFor(x => x)
            .Must(x => x.HeightCm.HasValue || x.WeightKg.HasValue)
            .WithMessage("Nothing to update.");

        When(x => x.HeightCm.HasValue, () =>
        {
            RuleFor(x => x.HeightCm!.Value).InclusiveBetween(30, 300);
        });

        When(x => x.WeightKg.HasValue, () =>
        {
            RuleFor(x => x.WeightKg!.Value).InclusiveBetween(2, 500);
        });
    }
}
