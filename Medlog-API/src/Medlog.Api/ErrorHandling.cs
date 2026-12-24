using Medlog.Application.Common;
using Microsoft.AspNetCore.Diagnostics;

namespace Medlog.Api;

public static class ErrorHandling
{
    /// <summary>
    /// Turns exceptions into JSON. The phone app reads "error" and "message".
    /// Unexpected errors are logged by the framework, and their details stay out of the reply.
    /// </summary>
    public static void UseJsonErrors(this WebApplication app) =>
        app.UseExceptionHandler(handler => handler.Run(async context =>
        {
            var exception = context.Features.Get<IExceptionHandlerFeature>()?.Error;
            var (status, message) = exception switch
            {
                InvalidCredentialsException => (StatusCodes.Status401Unauthorized, exception.Message),
                UnauthorizedAccessException => (StatusCodes.Status403Forbidden, "You cannot access this record."),
                InvalidRequestException or ArgumentException => (StatusCodes.Status400BadRequest, exception.Message),
                BadHttpRequestException bad => (bad.StatusCode, "The request is not valid."),
                ConflictException => (StatusCodes.Status409Conflict, exception.Message),
                ServiceNotConfiguredException => (StatusCodes.Status503ServiceUnavailable, exception.Message),
                _ => (StatusCodes.Status500InternalServerError, "Something went wrong."),
            };

            context.Response.StatusCode = status;
            await context.Response.WriteAsJsonAsync(new { status, error = message, message });
        }));
}
