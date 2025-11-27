using FluentValidation;
using Medlog.Application.Auth.DTOs;

namespace Medlog.Application.Auth.Validation;
public sealed class LoginValidator : AbstractValidator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}
