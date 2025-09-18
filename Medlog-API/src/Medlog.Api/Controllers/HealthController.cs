using Microsoft.AspNetCore.Mvc;

[ApiController]
public sealed class HealthController : ControllerBase
{
    [HttpGet("/health")] public IActionResult Health() => Ok(new { ok = true });
}
