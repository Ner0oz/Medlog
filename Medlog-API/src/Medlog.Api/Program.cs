using System.Text;
using FluentValidation;                         // <-- needed for AddValidatorsFromAssembly
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Medlog.Application.Auth.Validation;
using Medlog.Infrastructure;
using Medlog.Application.Auth.Commands;   // Login
using Medlog.Application.Auth.DTOs;      // SignupRequest

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile("appsettings.Local.json", optional:true, reloadOnChange:true);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// MediatR + Validators (scan Application assembly)
builder.Services.AddMediatR(cfg =>
    cfg.RegisterServicesFromAssembly(typeof(Login).Assembly));

builder.Services.AddValidatorsFromAssembly(
    typeof(SignupRequest).Assembly);

// Infra (EF/Repos/Hasher/JWT)
builder.Services.AddInfrastructure(builder.Configuration);

// JWT bearer (for later protected endpoints)
var key = Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"] ?? "dev-key-change-me");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new()
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(key)
        };
    });

// CORS for RN/Expo (dev wide-open; tighten in prod)
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseHttpsRedirection();
app.UseCors();
app.UseSwagger(); app.UseSwaggerUI();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
