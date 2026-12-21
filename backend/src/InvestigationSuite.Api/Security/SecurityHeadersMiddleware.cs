namespace InvestigationSuite.Api.Security;

internal static class CorsPolicies
{
    public const string Frontend = "frontend";
}

/// <summary>
/// Baseline response headers (OWASP Secure Headers). The API returns JSON only, so the CSP can be maximally strict.
/// </summary>
internal sealed class SecurityHeadersMiddleware(RequestDelegate next)
{
    public Task InvokeAsync(HttpContext context)
    {
        var headers = context.Response.Headers;
        headers["X-Content-Type-Options"] = "nosniff";
        headers["X-Frame-Options"] = "DENY";
        headers["Referrer-Policy"] = "no-referrer";
        headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
        headers["Cross-Origin-Resource-Policy"] = "same-site";
        headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
        headers["Cache-Control"] = "no-store"; // case data must not land in shared/browser caches
        return next(context);
    }
}
