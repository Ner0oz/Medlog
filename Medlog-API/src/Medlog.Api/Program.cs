// src/Medlog.Api/Program.cs
using System.Text.Json.Serialization;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.Extensions.Logging;
using Microsoft.OpenApi.Models;
using Microsoft.AspNetCore.HttpOverrides;
using Medlog.Api;
using Medlog.Infrastructure;
using Medlog.Infrastructure.Schedules;
using Medlog.Domain.Abstractions.Security;
using Medlog.Infrastructure.Security;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;

Console.WriteLine("▶ 0. Creating builder");
var builder = WebApplication.CreateBuilder(args);

// Console logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.SetMinimumLevel(LogLevel.Information);

// Every SQL statement, but only while developing.
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command",
    builder.Environment.IsDevelopment() ? LogLevel.Information : LogLevel.Warning);

// Only for "dotnet run" on your own computer. Tests must never pick up a real database from this file.
if (builder.Environment.IsDevelopment())
    builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

// ── MVC / JSON ────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 1. Add controllers + JSON options");
builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});


builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
  o.ForwardedHeaders = ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedFor;
  // If you want to be strict, set KnownProxies/KnownNetworks to ngrok’s upstream,
  // but usually not required for dev.
});



// ── Swagger ───────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 2. Add Swagger");
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Medlog API", Version = "v1" });

    c.MapType<DateOnly>(() => new OpenApiSchema { Type = "string", Format = "date" });
    c.MapType<TimeOnly>(() => new OpenApiSchema { Type = "string", Format = "time" });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Paste JWT here (without the word 'Bearer').",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// ── Request handlers + FluentValidation
Console.WriteLine("▶ 3. Add handlers + FluentValidation");
builder.Services.AddScoped<Medlog.Application.Auth.Handlers.SignupHandler>();
builder.Services.AddScoped<Medlog.Application.Auth.Handlers.LoginHandler>();
builder.Services.AddScoped<Medlog.Application.Profile.Handlers.GetProfileHandler>();
builder.Services.AddScoped<Medlog.Application.Health.Handlers.GetSubjectMetricsHandler>();
builder.Services.AddScoped<Medlog.Application.Health.Handlers.UpsertSubjectMetricsHandler>();
builder.Services.AddValidatorsFromAssembly(typeof(Medlog.Application.Auth.DTOs.SignupRequest).Assembly);

builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddFluentValidationClientsideAdapters();

// ── Infrastructure ────────────────────────────────────────────────────────────
Console.WriteLine("▶ 4. Add Infrastructure");
builder.Services.AddInfrastructure(builder.Configuration);

// لا تعيد تسجيل IPasswordHasher هنا
builder.Services.AddScoped<ScheduleService>();

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<Medlog.Domain.Abstractions.Services.ICurrentUser, Medlog.Api.Services.CurrentUser>();

// ── Auth (JWT) ────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 5. Configure JWT AuthN");
builder.AddSignIn();
builder.Services.AddHostedService<HourlyJob>();
builder.Services.AddHealthChecks().AddDbContextCheck<Medlog.Infrastructure.Persistence.MedlogDbContext>("database");

builder.Services.AddDemoRateLimit();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

Console.WriteLine("▶ 6. Build app");
var app = builder.Build();

Console.WriteLine("▶ 7. Configure middleware");
app.UseJsonErrors();

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
  ForwardedHeaders = ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedFor
});

app.UseSwagger();
app.UseSwaggerUI();

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

Console.WriteLine("▶ 8. Map controllers");
app.MapControllers();
app.MapHealthChecks("/health").AllowAnonymous();
app.MapGet("/", () => Results.Redirect("/swagger")).AllowAnonymous().ExcludeFromDescription();

await app.PrepareDatabaseAsync();

Console.WriteLine("▶ 9. Run");
app.Run();

public partial class Program;
