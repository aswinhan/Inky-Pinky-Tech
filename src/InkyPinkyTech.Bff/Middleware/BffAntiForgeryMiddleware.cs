namespace InkyPinkyTech.Bff.Middleware;

public sealed class BffAntiForgeryMiddleware(RequestDelegate next)
{
    private static readonly PathString ApiPrefix = new("/api");
    private static readonly PathString BffUserPath = new("/bff/user");

    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path;
        var requiresCsrf = path.StartsWithSegments(ApiPrefix, StringComparison.OrdinalIgnoreCase) ||
            path.Equals(BffUserPath, StringComparison.OrdinalIgnoreCase);

        if (requiresCsrf)
        {
            var hasValidHeader = context.Request.Headers.TryGetValue(HeaderNames.Csrf, out var headerValue) &&
                string.Equals(headerValue.ToString(), BffConstants.CsrfExpectedValue, StringComparison.Ordinal);

            if (!hasValidHeader)
            {
                PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "bff_csrf_missing"));
                var problem = new ProblemDetails
                {
                    Status = StatusCodes.Status403Forbidden,
                    Title = "Forbidden",
                    Detail = $"Missing or invalid '{HeaderNames.Csrf}' anti-forgery header.",
                    Type = "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.4",
                    Instance = path,
                };
                problem.Extensions["errorCode"] = "bff.csrf_required";
                problem.Extensions["traceId"] = context.TraceIdentifier;

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                await context.Response.WriteAsJsonAsync(problem, context.RequestAborted);
                return;
            }
        }

        await next(context);
    }
}
