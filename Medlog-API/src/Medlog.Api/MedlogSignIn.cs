using System.Security.Claims;
using System.Text;
using Medlog.Infrastructure.Mawid;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

namespace Medlog.Api;

/// <summary>
/// Three kinds of token are accepted, each on its own endpoints:
/// MedLog's own and a patient's pass from Mawid open the normal endpoints, and only a visit pass opens the clinic ones.
/// A visit pass stays between the two servers, so a doctor's browser never holds one.
/// </summary>
public static class MedlogSignIn
{
    public const string ClinicPolicy = "Clinic";
    public const string DoctorClaim = "doctor";

    private const string PatientScheme = "MawidPatient";
    private const string VisitScheme = "MawidVisit";
    private const string MawidIssuer = "mawid-api";
    private const int MinimumKeyLength = 32;

    public static void AddSignIn(this WebApplicationBuilder builder)
    {
        // Never fall back to a key that is written in the code: anyone could sign in as any user with it.
        var ownKey = ReadKey(builder.Configuration, "Jwt:Key")
            ?? throw new InvalidOperationException("Set Jwt:Key to a secret of at least 32 characters.");
        var mawidKey = ReadKey(builder.Configuration, "Mawid:SigningKey");
        if (mawidKey == ownKey)
            throw new InvalidOperationException("Mawid:SigningKey must differ from Jwt:Key.");

        var authentication = builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(o => o.TokenValidationParameters = new()
            {
                ValidateIssuer = false,
                ValidateAudience = false,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = ToSecurityKey(ownKey),
                ClockSkew = TimeSpan.FromMinutes(2),
            });

        string[] userSchemes = [JwtBearerDefaults.AuthenticationScheme];
        if (mawidKey is not null)
        {
            authentication.AddJwtBearer(PatientScheme, o => ConfigureMawid(o, mawidKey, audience: "medlog"));
            authentication.AddJwtBearer(VisitScheme, o => ConfigureMawid(o, mawidKey, audience: "medlog-visit"));
            userSchemes = [.. userSchemes, PatientScheme];
        }

        // Every endpoint needs a signed-in user unless it says [AllowAnonymous].
        var signedIn = new AuthorizationPolicyBuilder(userSchemes).RequireAuthenticatedUser().Build();
        builder.Services.AddAuthorizationBuilder()
            .SetDefaultPolicy(signedIn)
            .SetFallbackPolicy(signedIn)
            .AddPolicy(ClinicPolicy, policy =>
            {
                if (mawidKey is null) policy.RequireAssertion(_ => false);
                else policy.AddAuthenticationSchemes(VisitScheme).RequireAuthenticatedUser().RequireClaim(DoctorClaim);
            });
    }

    private static void ConfigureMawid(JwtBearerOptions options, string key, string audience)
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new()
        {
            ValidIssuer = MawidIssuer,
            ValidAudience = audience,
            IssuerSigningKey = ToSecurityKey(key),
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
            ClockSkew = TimeSpan.FromSeconds(30),
        };
        options.Events = new JwtBearerEvents { OnTokenValidated = SwapForMedlogUserAsync };
    }

    /// <summary>Replaces Mawid's user id with our own, so the usual access checks work unchanged.</summary>
    private static async Task SwapForMedlogUserAsync(TokenValidatedContext context)
    {
        if (!Guid.TryParse(context.Principal?.FindFirstValue("sub"), out var mawidUserId))
        {
            context.Fail("The token has no user id.");
            return;
        }

        // A separate scope, because CurrentUser remembers its first answer and nobody is signed in yet.
        await using var scope = context.HttpContext.RequestServices.CreateAsyncScope();
        var userId = await scope.ServiceProvider.GetRequiredService<MawidAccounts>().GetOrCreateUserIdAsync(
            mawidUserId, context.Principal.FindFirstValue("name"), ReadDemoExpiry(context.Principal), context.HttpContext.RequestAborted);

        List<Claim> claims = [new(ClaimTypes.NameIdentifier, userId.ToString())];
        if (context.Principal.FindFirstValue(DoctorClaim) is { Length: > 0 } doctor)
            claims.Add(new Claim(DoctorClaim, doctor));

        context.Principal = new ClaimsPrincipal(new ClaimsIdentity(claims, context.Scheme.Name));
    }

    // Only Mawid can set this: the token is signed.
    private static DateTimeOffset? ReadDemoExpiry(ClaimsPrincipal principal) =>
        long.TryParse(principal.FindFirstValue("demo_expires"), out var seconds) ? DateTimeOffset.FromUnixTimeSeconds(seconds) : null;

    private static string? ReadKey(IConfiguration configuration, string name)
    {
        var key = configuration[name];
        if (string.IsNullOrEmpty(key)) return null;

        return Encoding.UTF8.GetByteCount(key) >= MinimumKeyLength
            ? key
            : throw new InvalidOperationException($"{name} must be at least {MinimumKeyLength} characters.");
    }

    private static SymmetricSecurityKey ToSecurityKey(string key) => new(Encoding.UTF8.GetBytes(key));
}
