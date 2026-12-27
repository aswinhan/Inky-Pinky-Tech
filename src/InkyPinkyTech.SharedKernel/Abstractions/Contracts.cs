namespace InkyPinkyTech.SharedKernel.Abstractions;

public interface ITenantContext
{
    string TenantId { get; }
}

public interface ICurrentUserContext
{
    bool IsAuthenticated { get; }

    string? UserId { get; }

    string? Email { get; }

    string? DisplayName { get; }

    IReadOnlyCollection<string> Roles { get; }

    bool IsInRole(string role);
}

public interface IEndpoint
{
    void MapEndpoint(IEndpointRouteBuilder app);
}

public interface IModuleDatabaseMigrator
{
    string ModuleName { get; }

    Task MigrateAsync(IServiceProvider serviceProvider, CancellationToken cancellationToken);
}

public interface IPolicyFactory
{
    void ConfigurePolicies(Microsoft.AspNetCore.Authorization.AuthorizationOptions options);
}
