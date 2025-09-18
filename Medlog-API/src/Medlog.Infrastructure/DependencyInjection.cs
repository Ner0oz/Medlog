using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Medlog.Infrastructure.Persistence;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Infrastructure.Repositories;
using Medlog.Domain.Abstractions.Security;
using Medlog.Infrastructure.Security;
using Medlog.Application.Auth;
using Medlog.Infrastructure.Auth;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Interactions;

namespace Medlog.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<MedlogDbContext>(opt =>
            opt.UseNpgsql(config.GetConnectionString("Default")));
        services.AddScoped<IInteractionService, InteractionService>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IUserProfileRepository, UserProfileRepository>();
        services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();
        services.AddSingleton<ITokenService, TokenService>();
        return services;
    }
}
