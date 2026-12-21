using System.Reflection;

namespace InvestigationSuite.UnitTests;

/// <summary>
/// Enforces Clean Architecture dependency rules in CI. If someone adds a forbidden reference,
/// the build goes red instead of the architecture rotting silently.
/// </summary>
public sealed class ArchitectureTests
{
    private static readonly Assembly Core = typeof(Core.Domain.Entities.InvestigationCase).Assembly;
    private static readonly Assembly Services = typeof(Services.DependencyInjection).Assembly;

    private static string[] ReferencedSolutionAssemblies(Assembly assembly) =>
        [.. assembly.GetReferencedAssemblies()
            .Select(a => a.Name!)
            .Where(n => n.StartsWith("InvestigationSuite.", StringComparison.Ordinal))];

    [Fact]
    public void Core_references_no_other_layer()
    {
        Assert.Empty(ReferencedSolutionAssemblies(Core));
    }

    [Fact]
    public void Core_does_not_reference_EF_Core()
    {
        Assert.DoesNotContain(Core.GetReferencedAssemblies(), a => a.Name!.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
    }

    [Fact]
    public void Services_reference_only_Core()
    {
        Assert.Equal(["InvestigationSuite.Core"], ReferencedSolutionAssemblies(Services));
    }

    [Fact]
    public void Services_do_not_reference_EF_Core()
    {
        Assert.DoesNotContain(Services.GetReferencedAssemblies(), a => a.Name!.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
    }
}
