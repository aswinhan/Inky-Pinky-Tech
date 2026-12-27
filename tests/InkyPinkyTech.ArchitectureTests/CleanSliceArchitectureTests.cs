extern alias ApiApp;

namespace InkyPinkyTech.ArchitectureTests;

public sealed class CleanSliceArchitectureTests
{
    private static readonly Assembly[] SolutionAssemblies =
    [
        typeof(SharedKernel.Primitives.Result).Assembly,
        typeof(ServiceDefaults.Extensions).Assembly,
        typeof(ApiApp::Program).Assembly,
        typeof(Bff.Auth.BffAuthEndpoints).Assembly,
    ];

    [Fact]
    public void Solution_Should_Not_Reference_Commercial_Duende_Bff_Assemblies()
    {
        foreach (var assembly in SolutionAssemblies)
        {
            var referenced = assembly.GetReferencedAssemblies()
                .Select(static a => a.Name ?? string.Empty)
                .Where(static name => name.StartsWith("Duende.Bff", StringComparison.OrdinalIgnoreCase) ||
                    name.StartsWith("Duende.BFF", StringComparison.Ordinal))
                .ToArray();

            Assert.True(
                referenced.Length == 0,
                $"Assembly '{assembly.GetName().Name}' must not reference commercial Duende.BFF packages. Found: {string.Join(", ", referenced)}");
        }
    }

    [Fact]
    public void Domain_Types_Should_Not_Depend_On_EfCore_AspNet_Features_Or_Infrastructure()
    {
        var allTypes = Types.InAssemblies(SolutionAssemblies)
            .That()
            .ResideInNamespaceContaining(".Domain");

        var result = allTypes
            .ShouldNot()
            .HaveDependencyOnAny(
                "Microsoft.EntityFrameworkCore",
                "Microsoft.AspNetCore",
                "Features",
                "Infrastructure")
            .GetResult();

        Assert.True(
            result.IsSuccessful,
            $"Domain dependency violations found: {string.Join(", ", result.FailingTypeNames ?? [])}");
    }

    [Fact]
    public void Modules_Should_Not_Reference_Other_Module_Internals()
    {
        string[] knownModules = ["Publishing", "Media", "Audience", "Discovery", "Analytics"];

        foreach (var sourceModule in knownModules)
        {
            var otherInternals = knownModules
                .Where(m => !string.Equals(m, sourceModule, StringComparison.Ordinal))
                .Select(m => $"InkyPinkyTech.Modules.{m}.Internal")
                .ToArray();

            var result = Types.InAssemblies(SolutionAssemblies)
                .That()
                .ResideInNamespace($"InkyPinkyTech.Modules.{sourceModule}")
                .ShouldNot()
                .HaveDependencyOnAny(otherInternals)
                .GetResult();

            Assert.True(
                result.IsSuccessful,
                $"Cross-module internal dependency violations in {sourceModule}: {string.Join(", ", result.FailingTypeNames ?? [])}");
        }
    }
}
