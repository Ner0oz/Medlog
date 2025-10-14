using System.Text;
using System.Text.Json.Serialization;
using FluentValidation;
using FluentValidation.AspNetCore; // ✅ correct casing
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Microsoft.AspNetCore.HttpOverrides;
using Medlog.Infrastructure;
using Medlog.Infrastructure.Schedules;
using Medlog.Domain.Abstractions.Security;
using Medlog.Infrastructure.Security;
using Medlog.Application.Auth.Commands;         // MediatR scan anchor
using Medlog.Application.Auth.DTOs;            // Validators scan anchor
using Medlog.Application.Interactions.Queries; // If used elsewhere

Console.WriteLine("▶ 0. Creating builder");
var builder = WebApplication.CreateBuilder(args);

// Console logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.SetMinimumLevel(LogLevel.Information);

// Optional local overrides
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

// If you installed FluentValidation.AspNetCore, keep these:
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddFluentValidationClientsideAdapters(); // optional

// ── Infrastructure (EF/Repos/Hasher/JWT implementations) ─────────────────────
Console.WriteLine("▶ 4. Add Infrastructure");
builder.Services.AddInfrastructure(builder.Configuration);

// ⚠️ Do NOT re-register IPasswordHasher here; Infrastructure already adds it as Singleton
// builder.Services.AddScoped<IPasswordHasher, BcryptPasswordHasher>();

// Concrete schedules service (controller uses this)
builder.Services.AddScoped<ScheduleService>();

// Correct casing:
builder.Services.AddHttpContextAccessor();
// If you implemented CurrentUser in Medlog.Api.Services:
builder.Services.AddScoped<Medlog.Domain.Abstractions.Services.ICurrentUser, Medlog.Api.Services.CurrentUser>();

// ── Auth (JWT) ────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 5. Configure JWT AuthN");
var key = Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] ?? "dev-key-change-me");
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

// CORS (dev; loosen as needed)
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

Console.WriteLine("▶ 6. Build app");
var app = builder.Build();


// ── Exceptions → map UnauthorizedAccessException to 401 JSON ─────────────────
Console.WriteLine("▶ 7. Configure middleware");
app.UseExceptionHandler(cfg =>
{
    cfg.Run(async ctx =>
    {
        var feature = ctx.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>();
        var ex = feature?.Error;

        if (ex is UnauthorizedAccessException uae)
        {
            Console.WriteLine($"AUTH 401: reason={uae.Message}");
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await ctx.Response.WriteAsJsonAsync(new { error = "Invalid credentials." });
            return;
        }
    });
});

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

Console.WriteLine("▶ 9. Run");
app.Run();
