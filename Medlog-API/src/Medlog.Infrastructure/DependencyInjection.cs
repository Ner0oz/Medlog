// src/Medlog.Infrastructure/DependencyInjection.cs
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
using Medlog.Infrastructure.Medications;
using Medlog.Infrastructure.Schedules;
using Npgsql;                         // <-- مهم
using Medlog.Domain.Entities;        // <-- لالتقاط DoseStatus

namespace Medlog.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddScoped<RlsConnectionInterceptor>();

        // ✅ سجّل enum مرة واحدة قبل AddDbContext
        // يعمل مع نسخ Npgsql الأقدم (بدون DataSourceBuilder)
        // NpgsqlConnection.GlobalTypeMapper.MapEnum<DoseStatus>("dose_status");

        services.AddDbContext<MedlogDbContext>((sp, opt) =>
        {
            opt.UseNpgsql(config.GetConnectionString("Default"))
               .UseSnakeCaseNamingConvention();

            opt.AddInterceptors(sp.GetRequiredService<RlsConnectionInterceptor>());
        });

        services.AddScoped<IInteractionService, InteractionService>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IUserProfileRepository, UserProfileRepository>();
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();
        services.AddScoped<MedicationsQueryService>();
        services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();
        services.AddSingleton<ITokenService, TokenService>();
        services.AddScoped<Medlog.Infrastructure.Schedules.ScheduleService>();
        services.AddScoped<ScheduleService>();
        return services;
    }
}
