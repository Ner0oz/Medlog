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
using Medlog.Infrastructure.Dependents;
using Medlog.Infrastructure.Storage;
using Medlog.Infrastructure.Vitals; // <-- ADD THIS USING DIRECTIVE


// If you're using Npgsql's built-in naming conventions:
// using Npgsql.EntityFrameworkCore.PostgreSQL.NamingConventions;
// If you're using EFCore.NamingConventions package, no extra using needed.

namespace Medlog.Infrastructure;

public static class DependencyInjection
{
public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
{
// was: services.AddSingleton<RlsConnectionInterceptor>();
services.AddScoped<RlsConnectionInterceptor>(); // <- Scoped or Transient

services.AddDbContext<MedlogDbContext>((sp, opt) =>
{
    opt.UseNpgsql(config.GetConnectionString("Default"))
       .UseSnakeCaseNamingConvention();

    // DI-aware resolution — safe for scoped interceptor
    opt.AddInterceptors(sp.GetRequiredService<RlsConnectionInterceptor>());
});



    services.AddScoped<IInteractionService, InteractionService>();
    services.AddScoped<IUserRepository, UserRepository>();
    services.AddScoped<IUserProfileRepository, UserProfileRepository>();
    services.AddScoped<IUnitOfWork, EfUnitOfWork>();
    services.AddScoped<ISubjectMetricsRepository, SubjectMetricsRepository>();
    services.AddScoped<ISubjectAccessService, SubjectAccessService>();
    services.AddScoped<IDependentsService, DependentsService>();
    services.AddScoped<ISubjectLinkCodeRepository, SubjectLinkCodeRepository>();
    services.AddScoped<ISubjectReadRepository, SubjectReadRepository>();
    services.AddScoped<ISubjectReadService, SubjectReadService>();
    services.AddHttpClient<SupabaseStorage>();
    services.AddScoped<MedicationsQueryService>();
    services.AddScoped<Medlog.Infrastructure.Schedules.ScheduleService>();
    services.AddScoped<ScheduleService>();
    services.AddScoped<VitalService>();
    services.AddScoped<Medlog.Infrastructure.Mawid.MawidAccounts>();
    services.AddScoped<Medlog.Infrastructure.Demo.SampleRecord>();
    services.AddScoped<Medlog.Infrastructure.Clinic.ClinicService>();


    services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();
    services.AddSingleton<ITokenService, TokenService>();
    return services;
}

}
