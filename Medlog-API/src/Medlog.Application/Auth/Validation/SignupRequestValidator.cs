using FluentValidation;
using Medlog.Application.Auth.DTOs;

namespace Medlog.Application.Auth.Validation;

public sealed class SignupRequestValidator : AbstractValidator<SignupRequest>
{
    public SignupRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty().MinimumLength(8);
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Phone).NotEmpty().MaximumLength(24);
        RuleFor(x => x.Dob).LessThanOrEqualTo(DateOnly.FromDateTime(DateTime.UtcNow));
    }
}
