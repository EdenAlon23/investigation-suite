using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace InvestigationSuite.Data;

/// <summary>
/// Used only by `dotnet ef` (migrations add / script). Lets the tooling build the model without booting the API.
/// The connection string is a local placeholder; `migrations add` never connects.
/// </summary>
internal sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<InvestigationSuiteDbContext>
{
    public InvestigationSuiteDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Postgres")
            ?? "Host=localhost;Database=investigation_suite;Username=design_time";
        var options = new DbContextOptionsBuilder<InvestigationSuiteDbContext>()
            .UseNpgsql(connectionString)
            .UseSnakeCaseNamingConvention()
            .Options;
        return new InvestigationSuiteDbContext(options);
    }
}
