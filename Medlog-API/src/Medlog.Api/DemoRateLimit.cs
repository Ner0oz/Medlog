using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Medlog.Api;

/// <summary>Anyone can start a demo, and each one fills a record, so one visitor can only start a few.</summary>
public static class DemoRateLimit
{
    public const string Policy = "demo";

    public static IServiceCollection AddDemoRateLimit(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(Policy, context => RateLimitPartition.GetFixedWindowLimiter(ReadVisitor(context), _ =>
                new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1) }));
        });

    // Behind a host's proxy every visitor has the proxy's address, so the setting names the header with the real one.
    // It must be a header that the proxy always overwrites, never one that callers can set.
    private static string ReadVisitor(HttpContext context)
    {
        var header = context.RequestServices.GetRequiredService<IConfiguration>()["Proxy:ClientIpHeader"];
        var fromProxy = string.IsNullOrEmpty(header) ? null : context.Request.Headers[header].ToString();
        return string.IsNullOrEmpty(fromProxy) ? context.Connection.RemoteIpAddress?.ToString() ?? "unknown" : fromProxy;
    }
}
