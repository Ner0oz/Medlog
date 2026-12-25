using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Medlog.Api;

/// <summary>
/// Hides sign-up and login when Accounts:Enabled is false. The public demo uses that:
/// everyone arrives through Mawid, so nobody can leave real details here.
/// </summary>
[AttributeUsage(AttributeTargets.Class)]
public sealed class OwnAccountsOnlyAttribute : Attribute, IResourceFilter
{
    public void OnResourceExecuting(ResourceExecutingContext context)
    {
        var configuration = context.HttpContext.RequestServices.GetRequiredService<IConfiguration>();
        if (!configuration.GetValue("Accounts:Enabled", true))
            context.Result = new NotFoundResult();
    }

    public void OnResourceExecuted(ResourceExecutedContext context) { }
}
