using InvestigationSuite.Api.Security;
using InvestigationSuite.Data;
using InvestigationSuite.Services;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false); // don't advertise the server stack

// Secrets come from environment variables / user-secrets / Key Vault — never appsettings.json in git.
var connectionString = builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException("ConnectionStrings__Postgres is not configured.");

builder.Services
    .AddDataLayer(connectionString)
    .AddServicesLayer();

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails(); // RFC 9457 errors; no stack traces to clients
builder.Services.AddHealthChecks().AddDbContextCheck<InvestigationSuiteDbContext>("postgres");

// Strict CORS: explicit origin allow-list from config. Never AllowAnyOrigin together with credentials.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddPolicy(CorsPolicies.Frontend, p => p
    .WithOrigins(allowedOrigins)
    .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
    .WithHeaders("Authorization", "Content-Type", "X-Correlation-Id")
    .AllowCredentials()));

builder.Services.AddHsts(o =>
{
    o.MaxAge = TimeSpan.FromDays(365);
    o.IncludeSubDomains = true;
});

var app = builder.Build();

app.UseExceptionHandler();
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}
else
{
    app.MapOpenApi(); // API description only in dev
}

app.UseHttpsRedirection();
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseCors(CorsPolicies.Frontend);

// Authentication/authorization (JWT bearer + policies) are wired in the auth feature; see docs/security-baseline.md §3.
// app.UseAuthentication();
// app.UseAuthorization();

app.MapHealthChecks("/health/live", new() { Predicate = _ => false }); // process is up
app.MapHealthChecks("/health/ready");                                  // DB reachable
app.MapControllers();

await app.RunAsync().ConfigureAwait(false);

/// <summary>Exposed for WebApplicationFactory integration tests.</summary>
public partial class Program;
