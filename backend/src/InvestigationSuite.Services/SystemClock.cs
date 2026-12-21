using InvestigationSuite.Core.Contracts.Security;

namespace InvestigationSuite.Services;

internal sealed class SystemClock : IClock
{
    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;
}
