using InvestigationSuite.Core.Contracts.Persistence;
using InvestigationSuite.Data.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace InvestigationSuite.Data;

public static class DependencyInjection
{
    /// <summary>The only public surface of the Data layer: the API calls this, nothing else knows the concrete types.</summary>
    public static IServiceCollection AddDataLayer(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<InvestigationSuiteDbContext>(o => o
            .UseNpgsql(connectionString, npgsql => npgsql.EnableRetryOnFailure(3))
            .UseSnakeCaseNamingConvention());

        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<ICaseRepository, CaseRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IAuditLog, AuditLog>();
        return services;
    }
}
