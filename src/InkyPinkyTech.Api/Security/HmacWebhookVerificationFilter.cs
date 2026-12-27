namespace InkyPinkyTech.Api.Security;

public sealed class HmacWebhookOptions
{
    public const string SectionName = "Webhooks";

    public string Secret { get; set; } = string.Empty;
}

public sealed class HmacWebhookVerificationFilter(IOptions<HmacWebhookOptions> options) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var httpContext = context.HttpContext;
        var secret = options.Value.Secret;
        if (string.IsNullOrEmpty(secret))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "webhook_secret_missing"));
            return Results.Problem(
                title: "Unauthorized",
                detail: "Webhook signing is not configured.",
                statusCode: StatusCodes.Status401Unauthorized,
                extensions: new Dictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["errorCode"] = "webhook.not_configured",
                    ["traceId"] = httpContext.TraceIdentifier,
                });
        }

        if (!httpContext.Request.Headers.TryGetValue(HeaderNames.WebhookSignature, out var rawSignature))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "webhook_signature_missing"));
            return Results.Problem(
                title: "Unauthorized",
                detail: $"Missing required '{HeaderNames.WebhookSignature}' header.",
                statusCode: StatusCodes.Status401Unauthorized,
                extensions: new Dictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["errorCode"] = "webhook.signature_missing",
                    ["traceId"] = httpContext.TraceIdentifier,
                });
        }

        httpContext.Request.EnableBuffering();
        using var memoryStream = new MemoryStream();
        await httpContext.Request.Body.CopyToAsync(memoryStream, httpContext.RequestAborted);
        httpContext.Request.Body.Position = 0;

        var computed = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), memoryStream.ToArray());
        var signatureHex = rawSignature.ToString().Trim();
        if (signatureHex.StartsWith("sha256=", StringComparison.OrdinalIgnoreCase))
        {
            signatureHex = signatureHex["sha256=".Length..];
        }

        byte[] provided;
        try
        {
            provided = Convert.FromHexString(signatureHex);
        }
        catch (FormatException)
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "webhook_signature_malformed"));
            return Results.Problem(
                title: "Unauthorized",
                detail: "Invalid webhook signature encoding.",
                statusCode: StatusCodes.Status401Unauthorized,
                extensions: new Dictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["errorCode"] = "webhook.signature_invalid",
                    ["traceId"] = httpContext.TraceIdentifier,
                });
        }

        if (!CryptographicOperations.FixedTimeEquals(computed, provided))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "webhook_signature_mismatch"));
            return Results.Problem(
                title: "Unauthorized",
                detail: "Webhook signature verification failed.",
                statusCode: StatusCodes.Status401Unauthorized,
                extensions: new Dictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["errorCode"] = "webhook.signature_invalid",
                    ["traceId"] = httpContext.TraceIdentifier,
                });
        }

        return await next(context);
    }
}
