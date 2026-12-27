using InkyPinkyTech.SharedKernel.Abstractions;

namespace InkyPinkyTech.SharedKernel.Filters;

public sealed record IdempotentResponseEnvelope(int StatusCode, string ContentType, string Body);

public sealed class IdempotencyEndpointFilter(HybridCache hybridCache, ITenantContext tenantContext) : IEndpointFilter
{
    private static readonly TimeSpan DefaultTtl = TimeSpan.FromHours(24);
    private const int MaxKeyLength = 128;

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var httpContext = context.HttpContext;
        if (!httpContext.Request.Headers.TryGetValue(Constants.HeaderNames.IdempotencyKey, out var rawKey))
        {
            return await next(context);
        }

        var idempotencyKey = rawKey.ToString().Trim();
        if (string.IsNullOrEmpty(idempotencyKey) || idempotencyKey.Length > MaxKeyLength)
        {
            return Results.Problem(
                title: "Bad Request",
                detail: $"Header '{Constants.HeaderNames.IdempotencyKey}' must be between 1 and {MaxKeyLength} characters.",
                statusCode: StatusCodes.Status400BadRequest,
                extensions: new Dictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["errorCode"] = "idempotency.invalid_key",
                    ["traceId"] = httpContext.TraceIdentifier,
                });
        }

        var cacheKey = Constants.CacheKeys.Idempotency(
            tenantContext.TenantId,
            httpContext.Request.Method,
            httpContext.Request.Path.Value ?? "/",
            idempotencyKey);

        var cached = await hybridCache.GetOrCreateAsync<IdempotentResponseEnvelope?>(
            cacheKey,
            static _ => ValueTask.FromResult<IdempotentResponseEnvelope?>(null),
            new HybridCacheEntryOptions
            {
                Expiration = DefaultTtl,
                LocalCacheExpiration = TimeSpan.FromMinutes(5),
            },
            cancellationToken: httpContext.RequestAborted);

        if (cached is not null)
        {
            return Results.Content(cached.Body, cached.ContentType, Encoding.UTF8, cached.StatusCode);
        }

        var result = await next(context);
        if (result is IStatusCodeHttpResult { StatusCode: >= 200 and < 300 } statusResult &&
            result is IValueHttpResult valueResult &&
            valueResult.Value is not null)
        {
            var envelope = new IdempotentResponseEnvelope(
                statusResult.StatusCode ?? StatusCodes.Status200OK,
                "application/json",
                JsonSerializer.Serialize(valueResult.Value));

            await hybridCache.SetAsync(
                cacheKey,
                envelope,
                new HybridCacheEntryOptions
                {
                    Expiration = DefaultTtl,
                    LocalCacheExpiration = TimeSpan.FromMinutes(5),
                },
                cancellationToken: httpContext.RequestAborted);
        }

        return result;
    }
}
