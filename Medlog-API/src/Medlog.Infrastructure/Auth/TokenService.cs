using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Medlog.Application.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Medlog.Infrastructure.Auth;

public sealed class TokenService(IConfiguration config) : ITokenService
{
    public string CreateAccessToken(Guid userId, string email)
    {
        var keyStr = config["Jwt:Key"] ?? throw new Exception("Jwt:Key missing");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(keyStr));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var minutes = int.TryParse(config["Jwt:AccessTokenMinutes"], out var m) ? m : 60;

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, userId.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, email)
            },
            expires: DateTime.UtcNow.AddMinutes(minutes),
            signingCredentials: creds
        );
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
