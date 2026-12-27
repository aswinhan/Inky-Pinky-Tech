namespace InkyPinkyTech.Bff.Proxy;

public static class BffProxyTransforms
{
    private static readonly string[] ProtectedApiPrefixes =
    [
        "/api/v1/admin",
        "/api/v1/ops",
        "/api/v1/rbac",
    ];

    public static bool RequiresAuthenticatedToken(PathString path)
    {
        foreach (var prefix in ProtectedApiPrefixes)
        {
            if (path.StartsWithSegments(prefix, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        return false;
    }

    public static async ValueTask ApplyRequestTransformAsync(RequestTransformContext transformContext)
    {
        // ALWAYS strip browser Cookie and client-supplied Authorization headers before forwarding upstream.
        transformContext.ProxyRequest.Headers.Remove("Cookie");
        transformContext.ProxyRequest.Headers.Authorization = null;

        var httpContext = transformContext.HttpContext;
        var isAuthenticated = httpContext.User.Identity?.IsAuthenticated == true;
        string? accessToken = null;

        if (isAuthenticated)
        {
            try
            {
                var tokenResult = await httpContext.GetUserAccessTokenAsync(ct: httpContext.RequestAborted);
                if (tokenResult.Succeeded && !string.IsNullOrWhiteSpace(tokenResult.Token?.AccessToken))
                {
                    accessToken = tokenResult.Token.AccessToken;
                }
            }
            catch (InvalidOperationException)
            {
                // Token management service may not be registered in minimal isolated unit tests.
            }
        }

        if (!string.IsNullOrWhiteSpace(accessToken))
        {
            transformContext.ProxyRequest.Headers.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", accessToken);
            PlatformMeters.BffProxyRequests.Add(1, new KeyValuePair<string, object?>("auth", "bearer"));
            return;
        }

        if (RequiresAuthenticatedToken(httpContext.Request.Path))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "bff_missing_upstream_token"));
            httpContext.Response.StatusCode = StatusCodes.Status401Unauthorized;
            var problem = new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Unauthorized",
                Detail = "A valid user session is required to access this endpoint.",
                Type = "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.2",
                Instance = httpContext.Request.Path,
            };
            problem.Extensions["errorCode"] = "bff.token_required";
            problem.Extensions["traceId"] = httpContext.TraceIdentifier;
            await httpContext.Response.WriteAsJsonAsync(problem, httpContext.RequestAborted);
            return;
        }

        PlatformMeters.BffProxyRequests.Add(1, new KeyValuePair<string, object?>("auth", "anonymous"));
    }
}
