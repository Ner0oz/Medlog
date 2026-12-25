using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;                    // <-- needed for ClaimTypes
using System.Text;
using Medlog.Domain.Abstractions.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Medlog.Infrastructure.Auth;

public sealed class TokenService(IConfiguration config) : ITokenService
{
    public string CreateAccessToken(Guid userId, string email, DateTimeOffset? expiresAt = null)
    {
        var keyStr = config["Jwt:Key"] ?? throw new Exception("Jwt:Key missing");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(keyStr));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var minutes = int.TryParse(config["Jwt:AccessTokenMinutes"], out var m) ? m : 60;

        var claims = new[]
        {
            // keep sub for standards
            new Claim(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, email),

            // add this so your controllers can read the user id easily:
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),   // <<< add this line
            // optional convenience:
            new Claim(ClaimTypes.Name, userId.ToString())
        };

        var token = new JwtSecurityToken(
            issuer:   config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims:   claims,
            expires:  expiresAt?.UtcDateTime ?? DateTime.UtcNow.AddMinutes(minutes),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
