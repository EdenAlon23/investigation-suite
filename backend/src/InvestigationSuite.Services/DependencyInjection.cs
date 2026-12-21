using InvestigationSuite.Core.Contracts.Security;
using Microsoft.Extensions.DependencyInjection;

namespace InvestigationSuite.Services;

public static class DependencyInjection
{
    /// <summary>Business services register here as features land (case service, evidence service, auth service...).</summary>
    public static IServiceCollection AddServicesLayer(this IServiceCollection services)
    {
        services.AddSingleton<IClock, SystemClock>();
        return services;
    }
}
