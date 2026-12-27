namespace InkyPinkyTech.Api.Context;

public sealed class SingleTenantContext(IConfiguration configuration) : ITenantContext
{
    public string TenantId { get; } = configuration["Tenancy:DefaultTenantId"] ?? "InkyPinkyTech";
}

public sealed class HttpCurrentUserContext(IHttpContextAccessor httpContextAccessor) : ICurrentUserContext
{
    private ClaimsPrincipal? User => httpContextAccessor.HttpContext?.User;

    public bool IsAuthenticated => User?.Identity?.IsAuthenticated == true;

    public string? UserId => User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? User?.FindFirstValue("sub");

    public string? Email => User?.FindFirstValue(ClaimTypes.Email) ?? User?.FindFirstValue("email");

    public string? DisplayName => User?.FindFirstValue(ClaimTypes.Name) ?? User?.FindFirstValue("name");

    public IReadOnlyCollection<string> Roles =>
        User?.FindAll(BffConstants.RoleClaimType)
            .Concat(User.FindAll(ClaimTypes.Role))
            .Select(static c => c.Value)
            .Distinct(StringComparer.Ordinal)
            .ToArray() ?? [];

    public bool IsInRole(string role) => Roles.Contains(role, StringComparer.Ordinal);
}
