using System.Text;
using FluentValidation;                             // for AddValidatorsFromAssembly
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Medlog.Infrastructure;

// point MediatR scan at any type in Application assembly:
using Medlog.Application.Auth.Commands;             // e.g., Login
using Medlog.Application.Auth.DTOs;                 // e.g., SignupRequest
using Medlog.Application.Interactions.Queries;      // e.g., CheckInteractions
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    // Optional but handy: JWT button in Swagger UI
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Medlog API", Version = "v1" });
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
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// MediatR: a single scan of the Application assembly is enough
builder.Services.AddMediatR(cfg =>
    cfg.RegisterServicesFromAssembly(typeof(Login).Assembly));
// (No need to call AddMediatR a second time for CheckInteractions)

// FluentValidation: make sure the DI package is installed in the *API* project
// dotnet add src/Medlog.Api package FluentValidation.DependencyInjectionExtensions
builder.Services.AddValidatorsFromAssembly(typeof(SignupRequest).Assembly);

// Infra (EF/Repos/Hasher/JWT)
builder.Services.AddInfrastructure(builder.Configuration);

// JWT bearer (for protected endpoints)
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

// CORS for RN/Expo (wide-open in dev; tighten in prod)
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseExceptionHandler(cfg =>
{
    cfg.Run(async ctx =>
    {
        var feature = ctx.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>();
        if (feature?.Error is UnauthorizedAccessException)
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await ctx.Response.WriteAsJsonAsync(new { error = "Invalid credentials." });
            return;
        }
        throw feature!.Error;
    });
});


// In dev, Swagger on; you can keep it always-on while building
app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();     // ok with cloudflared; client is https at the edge
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.Run();
