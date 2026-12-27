extern alias ApiApp;

namespace InkyPinkyTech.ArchitectureTests;

public sealed class EndpointAuthorizationAuditTests : IClassFixture<WebApplicationFactory<ApiApp::Program>>
{
    private static readonly HashSet<string> AuditedAnonymousRoutes = new(StringComparer.OrdinalIgnoreCase)
    {
        "/health",
        "/alive",
        "/api/v{version:apiVersion}/ping",
        "/openapi/{documentName}.json",
        "/scalar/{documentName?}",
        "/scalar/scalar.js",
        "/scalar/scalar.aspnetcore.js",
        "/scalar/favicon.svg",
    };

    private readonly WebApplicationFactory<ApiApp::Program> _factory;

    public EndpointAuthorizationAuditTests(WebApplicationFactory<ApiApp::Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public void Every_AllowAnonymous_Endpoint_Must_Be_Explicitly_Audited()
    {
        var dataSource = _factory.Services.GetRequiredService<EndpointDataSource>();
        var unauthorizedAnonymous = new List<string>();

        foreach (var endpoint in dataSource.Endpoints.OfType<RouteEndpoint>())
        {
            var allowsAnonymous = endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null;
            if (!allowsAnonymous)
            {
                continue;
            }

            var rawPattern = endpoint.RoutePattern.RawText ?? string.Empty;
            if (!AuditedAnonymousRoutes.Contains(rawPattern))
            {
                unauthorizedAnonymous.Add(rawPattern);
            }
        }

        Assert.True(
            unauthorizedAnonymous.Count == 0,
            $"Found unaudited AllowAnonymous endpoints: {string.Join(", ", unauthorizedAnonymous)}");
    }
}
