namespace InkyPinkyTech.Bff.Auth;

public sealed record BffClaim(string Type, string Value);

public static class BffAuthEndpoints
{
    public const string DisableSlidingKey = "Bff.DisableSliding";

    public static bool IsSafeLocalReturnUrl(string? returnUrl)
    {
        if (string.IsNullOrWhiteSpace(returnUrl))
        {
            return false;
        }

        if (!returnUrl.StartsWith('/'))
        {
            return false;
        }

        if (returnUrl.Length > 1 && (returnUrl[1] == '/' || returnUrl[1] == '\\'))
        {
            return false;
        }

        if (returnUrl.Contains('\r', StringComparison.Ordinal) ||
            returnUrl.Contains('\n', StringComparison.Ordinal))
        {
            return false;
        }

        return true;
    }

    public static string SanitizeReturnUrl(string? returnUrl) =>
        IsSafeLocalReturnUrl(returnUrl) ? returnUrl! : BffConstants.DefaultAdminReturnUrl;

    public static IEndpointRouteBuilder MapBffAuthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/bff/login", static (string? returnUrl) =>
        {
            var safeReturnUrl = SanitizeReturnUrl(returnUrl);
            var properties = new AuthenticationProperties
            {
                RedirectUri = safeReturnUrl,
            };
            return Results.Challenge(properties, [OpenIdConnectDefaults.AuthenticationScheme]);
        }).AllowAnonymous();

        app.MapGet("/bff/user", static (HttpContext context, string? slide) =>
        {
            if (string.Equals(slide, "false", StringComparison.OrdinalIgnoreCase))
            {
                context.Items[DisableSlidingKey] = true;
            }

            if (context.User.Identity?.IsAuthenticated != true)
            {
                var problem = new ProblemDetails
                {
                    Status = StatusCodes.Status401Unauthorized,
                    Title = "Unauthorized",
                    Detail = "Authentication is required.",
                    Type = "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.2",
                    Instance = context.Request.Path,
                };
                problem.Extensions["errorCode"] = "bff.unauthenticated";
                problem.Extensions["traceId"] = context.TraceIdentifier;
                return Results.Json(problem, statusCode: StatusCodes.Status401Unauthorized);
            }

            var claims = BuildUserClaims(context.User);
            return Results.Ok(claims);
        }).AllowAnonymous();

        app.MapGet("/bff/logout", static async (HttpContext context, string? sid) =>
        {
            if (context.User.Identity?.IsAuthenticated == true)
            {
                var userSid = context.User.FindFirstValue(BffConstants.SessionIdClaimType);
                if (string.IsNullOrEmpty(userSid) || !string.Equals(userSid, sid, StringComparison.Ordinal))
                {
                    PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "bff_logout_sid_mismatch"));
                    var problem = new ProblemDetails
                    {
                        Status = StatusCodes.Status400BadRequest,
                        Title = "Bad Request",
                        Detail = "Invalid or missing logout session identifier.",
                        Type = "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.1",
                        Instance = context.Request.Path,
                    };
                    problem.Extensions["errorCode"] = "bff.invalid_logout_sid";
                    problem.Extensions["traceId"] = context.TraceIdentifier;
                    return Results.Json(problem, statusCode: StatusCodes.Status400BadRequest);
                }

                try
                {
                    await context.RevokeRefreshTokenAsync();
                }
                catch (Exception)
                {
                    // Best-effort revocation; local cookie & OIDC sign-out still proceed.
                }
            }

            var properties = new AuthenticationProperties
            {
                RedirectUri = "/",
            };

            return Results.SignOut(
                properties,
                [CookieAuthenticationDefaults.AuthenticationScheme, OpenIdConnectDefaults.AuthenticationScheme]);
        }).AllowAnonymous();

        return app;
    }

    public static IReadOnlyList<BffClaim> BuildUserClaims(ClaimsPrincipal principal)
    {
        var result = new List<BffClaim>();

        AddFirstClaim(result, principal, "sub", ClaimTypes.NameIdentifier, "sub");
        AddFirstClaim(result, principal, "name", ClaimTypes.Name, "name", "preferred_username");
        AddFirstClaim(result, principal, "email", ClaimTypes.Email, "email");
        AddFirstClaim(result, principal, BffConstants.TenantIdClaimType, BffConstants.TenantIdClaimType);

        var roles = principal.FindAll(BffConstants.RoleClaimType)
            .Concat(principal.FindAll(ClaimTypes.Role))
            .Select(static c => c.Value)
            .Distinct(StringComparer.Ordinal);

        foreach (var role in roles)
        {
            result.Add(new BffClaim(BffConstants.RoleClaimType, role));
        }

        var sid = principal.FindFirstValue(BffConstants.SessionIdClaimType) ?? string.Empty;
        var logoutUrl = $"/bff/logout?sid={Uri.EscapeDataString(sid)}";
        result.Add(new BffClaim(BffConstants.LogoutUrlClaimType, logoutUrl));

        return result;
    }

    private static void AddFirstClaim(
        List<BffClaim> target,
        ClaimsPrincipal principal,
        string outputType,
        params string[] candidateTypes)
    {
        foreach (var type in candidateTypes)
        {
            var value = principal.FindFirstValue(type);
            if (!string.IsNullOrEmpty(value))
            {
                target.Add(new BffClaim(outputType, value));
                return;
            }
        }
    }
}
