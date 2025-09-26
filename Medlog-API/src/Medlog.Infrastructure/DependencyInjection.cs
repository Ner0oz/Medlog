using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Medlog.Infrastructure.Persistence;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Infrastructure.Repositories;
using Medlog.Domain.Abstractions.Security;
using Medlog.Infrastructure.Security;
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Interactions;
using Medlog.Infrastructure.Auth;
// If you're using Npgsql's built-in naming conventions:
// using Npgsql.EntityFrameworkCore.PostgreSQL.NamingConventions;
// If you're using EFCore.NamingConventions package, no extra using needed.

namespace Medlog.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<MedlogDbContext>(opt =>
            opt.UseNpgsql(config.GetConnectionString("Default"))
               .UseSnakeCaseNamingConvention());

        // Repositories & services
        services.AddScoped<IInteractionService, InteractionService>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IUserProfileRepository, UserProfileRepository>();
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();

        // Stateless singletons
        services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();
        services.AddSingleton<ITokenService, TokenService>();

        // Do NOT register MediatR handlers here; Api registers MediatR for Application assembly.
        return services;
    }
}
