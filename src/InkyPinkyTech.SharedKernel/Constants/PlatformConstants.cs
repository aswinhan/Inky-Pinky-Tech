namespace InkyPinkyTech.SharedKernel.Constants;

public enum AccessTier
{
    Public = 0,
    SubscribersOnly = 1,
    Premium = 2,
}

public static class PolicyNames
{
    public const string TenantAdmin = "TenantAdmin";
    public const string ContentEditor = "ContentEditor";
    public const string Viewer = "Viewer";
    public const string ApiKey = "ApiKey";
}

public static class RoleNames
{
    public const string TenantAdmin = "TenantAdmin";
    public const string ContentEditor = "ContentEditor";
    public const string Viewer = "Viewer";
}

public static class HeaderNames
{
    public const string Csrf = "X-CSRF";
    public const string IdempotencyKey = "Idempotency-Key";
    public const string ApiKey = "X-Api-Key";
    public const string WebhookSignature = "X-Webhook-Signature";
}

public static class FilterNames
{
    public const string TenantIsolation = "TenantIsolation";
    public const string SoftDelete = "SoftDelete";
}

public static class RateLimitPolicies
{
    public const string Global = "GlobalLimiter";
    public const string AuthStrict = "AuthStrict";
    public const string PublicFormStrict = "PublicFormStrict";
    public const string AiExpensive = "AiExpensive";
}

public static class CacheKeys
{
    public static string Idempotency(string tenantId, string method, string path, string key) =>
        $"idemp:{tenantId}:{method}:{path}:{key}";

    public static string SeoMetadata(string tenantId, string routeKey) =>
        $"seo:{tenantId}:{routeKey}";

    public static string ApiKeyRevoked(string keyId) =>
        $"apikey:revoked:{keyId}";
}

public static class BffConstants
{
    public const string SessionCookieName = "__Host-InkyPinkyTech.Bff";
    public const string CsrfExpectedValue = "1";
    public const string LogoutUrlClaimType = "bff:logout_url";
    public const string TenantIdClaimType = "tenant_id";
    public const string SessionIdClaimType = "sid";
    public const string RoleClaimType = "role";
    public const string DefaultAdminReturnUrl = "/admin";
}
