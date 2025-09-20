using System.Text;
using System.Text.Json.Serialization;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

using Medlog.Infrastructure;
using Medlog.Infrastructure.Schedules;
using Medlog.Application.Auth.Commands;         // MediatR scan anchor
using Medlog.Application.Auth.DTOs;            // Validators scan anchor
using Medlog.Application.Interactions.Queries; // If used elsewhere

// ──────────────────────────────────────────────────────────────────────────────
// 0) Host + logging
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 0. Creating builder");
var builder = WebApplication.CreateBuilder(args);

// Replace ConfigureLogging with builder.Logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.SetMinimumLevel(LogLevel.Information);


// Optional local overrides
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

// ──────────────────────────────────────────────────────────────────────────────
// 1) MVC / JSON
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 1. Add controllers + JSON options");
builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        // .NET 8/9 handles DateOnly/TimeOnly out of the box
        o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

// ──────────────────────────────────────────────────────────────────────────────
// 2) Swagger (with DateOnly/TimeOnly schema hints + JWT button)
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 2. Add Swagger");
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Medlog API", Version = "v1" });

    c.MapType<DateOnly>(() => new Microsoft.OpenApi.Models.OpenApiSchema { Type = "string", Format = "date" });
    c.MapType<TimeOnly>(() => new Microsoft.OpenApi.Models.OpenApiSchema { Type = "string", Format = "time" });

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
            new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
            Array.Empty<string>()
        }
    });
});

// ──────────────────────────────────────────────────────────────────────────────
// 3) MediatR + FluentValidation
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 3. Add MediatR + FluentValidation");
builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(Login).Assembly));
builder.Services.AddValidatorsFromAssembly(typeof(SignupRequest).Assembly);

// ──────────────────────────────────────────────────────────────────────────────
// 4) Infrastructure (EF/Repos/Hasher/JWT implementations)
//    If startup "hangs", it’s usually inside this call (DB/migrations).
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 4. Add Infrastructure");
builder.Services.AddInfrastructure(builder.Configuration);

// Concrete schedules service (controller uses this)
builder.Services.AddScoped<ScheduleService>();

// ──────────────────────────────────────────────────────────────────────────────
// 5) Auth (JWT)
// ──────────────────────────────────────────────────────────────────────────────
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

// ──────────────────────────────────────────────────────────────────────────────
// 6) Build
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 6. Build app");
var app = builder.Build();

// ──────────────────────────────────────────────────────────────────────────────
// 7) Global exception handling (maps UnauthorizedAccessException → 401 JSON)
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 7. Configure middleware");
app.UseExceptionHandler(cfg =>
{
    cfg.Run(async ctx =>
    {
        var feature = ctx.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>();
        if (feature?.Error is UnauthorizedAccessException)
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await ctx.Response.WriteAsJsonAsync(new { error = "Invalid credentials." });
            return; // DO NOT rethrow here
        }

        // Optionally return ProblemDetails for other errors (otherwise .NET default handler will apply)
        // ctx.Response.StatusCode = StatusCodes.Status500InternalServerError;
        // await ctx.Response.WriteAsJsonAsync(new { error = "Server error" });
    });
});

// ──────────────────────────────────────────────────────────────────────────────
// 8) Swagger, HTTPS, CORS, AuthZ
// ──────────────────────────────────────────────────────────────────────────────
app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

// ──────────────────────────────────────────────────────────────────────────────
// 9) Map endpoints & run
// ──────────────────────────────────────────────────────────────────────────────
Console.WriteLine("▶ 8. Map controllers");
app.MapControllers();

Console.WriteLine("▶ 9. Run");
app.Run();
