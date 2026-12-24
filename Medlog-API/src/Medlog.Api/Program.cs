// src/Medlog.Api/Program.cs
using System.Text;
using System.Text.Json.Serialization;
using FluentValidation;
using FluentValidation.AspNetCore;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Microsoft.AspNetCore.HttpOverrides;
using Medlog.Api;
using Medlog.Infrastructure;
using Medlog.Infrastructure.Schedules;
using Medlog.Domain.Abstractions.Security;
using Medlog.Infrastructure.Security;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Application.Interactions.Queries;

Console.WriteLine("▶ 0. Creating builder");
var builder = WebApplication.CreateBuilder(args);

// Console logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.SetMinimumLevel(LogLevel.Information);

// (اختياري للتشخيص) فعّل الـEF SQL لفترة
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Information);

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

// ── MediatR + FluentValidation ────────────────────────────────────────────────
Console.WriteLine("▶ 3. Add MediatR + FluentValidation");
builder.Services.AddMediatR(cfg =>
    cfg.RegisterServicesFromAssembly(typeof(Medlog.Application.Auth.Handlers.SignupHandler).Assembly));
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
// Never fall back to a key that is written in the code: anyone could sign in as any user with it.
var key = Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] ?? "");
if (key.Length < 32)
    throw new InvalidOperationException("Set Jwt:Key to a secret of at least 32 characters.");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new()
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(key),
            ClockSkew = TimeSpan.FromMinutes(2)
        };
    });

// Every endpoint needs a signed-in user unless it says [AllowAnonymous].
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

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
app.UseAuthentication();
app.UseAuthorization();

Console.WriteLine("▶ 8. Map controllers");
app.MapControllers();

await app.PrepareDatabaseAsync();

Console.WriteLine("▶ 9. Run");
app.Run();

public partial class Program;
