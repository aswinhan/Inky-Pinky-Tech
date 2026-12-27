using InkyPinkyTech.Api.Context;
using InkyPinkyTech.Api.ExceptionHandlers;
using InkyPinkyTech.Api.Security;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults();
builder.Services.AddProductionRuntime(builder.Configuration, builder.Environment, "InkyPinkyTech.Api");
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ITenantContext, SingleTenantContext>();
builder.Services.AddScoped<ICurrentUserContext, HttpCurrentUserContext>();

// Hardened System.Text.Json (Pillar 6)
builder.Services.ConfigureHttpJsonOptions(static options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow;
    options.SerializerOptions.AllowDuplicateProperties = false;
    options.SerializerOptions.PropertyNameCaseInsensitive = false;
    options.SerializerOptions.RespectNullableAnnotations = true;
});

// Chained RFC 9457 ProblemDetails Exception Handlers
builder.Services.AddProblemDetails(static options =>
{
    options.CustomizeProblemDetails = static context =>
    {
        context.ProblemDetails.Extensions.TryAdd("traceId", context.HttpContext.TraceIdentifier);
    };
});
builder.Services.AddExceptionHandler<BadHttpRequestExceptionHandler>();
builder.Services.AddExceptionHandler<ConcurrencyExceptionHandler>();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Vanilla .NET 10 HybridCache + Redis L2
var redisConnectionString = builder.Configuration.GetConnectionString("redis");
IConnectionMultiplexer? redisMultiplexer = null;
if (!string.IsNullOrWhiteSpace(redisConnectionString))
{
    builder.Services.AddStackExchangeRedisCache(options =>
    {
        options.Configuration = redisConnectionString;
        options.InstanceName = "inkypinky:";
    });
    redisMultiplexer = ConnectionMultiplexer.Connect(redisConnectionString);
    builder.Services.AddSingleton(redisMultiplexer);
}
else
{
    builder.Services.AddDistributedMemoryCache();
}

builder.Services.AddHybridCache();

// Rate Limiting (Redis-backed when available; safe in-memory sliding window fallback)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = static async (context, cancellationToken) =>
    {
        context.HttpContext.Response.Headers.RetryAfter = "60";
        PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "rate_limited"));
        await Results.Problem(
            title: "Too Many Requests",
            detail: "Rate limit exceeded. Please try again later.",
            statusCode: StatusCodes.Status429TooManyRequests,
            extensions: new Dictionary<string, object?>(StringComparer.Ordinal)
            {
                ["errorCode"] = "rate_limit.exceeded",
                ["traceId"] = context.HttpContext.TraceIdentifier,
            }).ExecuteAsync(context.HttpContext);
    };

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
    {
        var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        if (redisMultiplexer is not null)
        {
            return RedisRateLimitPartition.GetSlidingWindowRateLimiter(
                $"{RateLimitPolicies.Global}:{key}",
                _ => new RedisSlidingWindowRateLimiterOptions
                {
                    ConnectionMultiplexerFactory = () => redisMultiplexer,
                    PermitLimit = 120,
                    Window = TimeSpan.FromMinutes(1),
                });
        }

        return RateLimitPartition.GetSlidingWindowLimiter(key, _ => new SlidingWindowRateLimiterOptions
        {
            PermitLimit = 120,
            Window = TimeSpan.FromMinutes(1),
            SegmentsPerWindow = 4,
            QueueLimit = 0,
        });
    });

    options.AddPolicy(RateLimitPolicies.AuthStrict, httpContext =>
        CreateSlidingPolicy(httpContext, redisMultiplexer, RateLimitPolicies.AuthStrict, permitLimit: 10, TimeSpan.FromMinutes(1)));
    options.AddPolicy(RateLimitPolicies.PublicFormStrict, httpContext =>
        CreateSlidingPolicy(httpContext, redisMultiplexer, RateLimitPolicies.PublicFormStrict, permitLimit: 5, TimeSpan.FromMinutes(1)));
    options.AddPolicy(RateLimitPolicies.AiExpensive, httpContext =>
        CreateSlidingPolicy(httpContext, redisMultiplexer, RateLimitPolicies.AiExpensive, permitLimit: 10, TimeSpan.FromMinutes(5)));
});

// Authentication & Fail-Closed Authorization
builder.Services.Configure<HmacWebhookOptions>(builder.Configuration.GetSection(HmacWebhookOptions.SectionName));
builder.Services.AddAuthentication(ScopedApiKeyOptions.SchemeName)
    .AddScheme<ScopedApiKeyOptions, ScopedApiKeyAuthenticationHandler>(
        ScopedApiKeyOptions.SchemeName,
        options =>
        {
            options.SigningSecret = builder.Configuration["ApiKeys:SigningSecret"] ?? string.Empty;
        });

builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();

    options.AddPolicy(PolicyNames.TenantAdmin, static policy =>
        policy.RequireRole(RoleNames.TenantAdmin));
    options.AddPolicy(PolicyNames.ContentEditor, static policy =>
        policy.RequireRole(RoleNames.TenantAdmin, RoleNames.ContentEditor));
    options.AddPolicy(PolicyNames.Viewer, static policy =>
        policy.RequireRole(RoleNames.TenantAdmin, RoleNames.ContentEditor, RoleNames.Viewer));
    options.AddPolicy(PolicyNames.ApiKey, static policy =>
        policy.AddAuthenticationSchemes(ScopedApiKeyOptions.SchemeName).RequireAuthenticatedUser());

    // Dynamic IPolicyFactory auto-discovery
    var policyFactories = typeof(Program).Assembly
        .GetTypes()
        .Where(static t => typeof(IPolicyFactory).IsAssignableFrom(t) && t is { IsClass: true, IsAbstract: false })
        .Select(static t => (IPolicyFactory)Activator.CreateInstance(t)!);

    foreach (var factory in policyFactories)
    {
        factory.ConfigurePolicies(options);
    }
});

// API Versioning & OpenAPI 3.1
builder.Services.AddApiVersioning(static options =>
{
    options.DefaultApiVersion = new ApiVersion(1, 0);
    options.ApiVersionReader = new UrlSegmentApiVersionReader();
    options.ReportApiVersions = true;
}).AddApiExplorer(static options =>
{
    options.GroupNameFormat = "'v'VVV";
    options.SubstituteApiVersionInUrl = true;
});

builder.Services.AddOpenApi("v1");

var app = builder.Build();

// Exact security middleware order (Pillar 6)
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseSecurityHeaders();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
    app.MapScalarApiReference("/scalar").AllowAnonymous();
}

app.MapDefaultEndpoints();

var v1 = app.NewVersionedApi()
    .MapGroup("/api/v{version:apiVersion}")
    .HasApiVersion(1, 0);

v1.MapGet("/ping", static () => Results.Ok(new { status = "ok" }))
    .WithName("GetApiPing")
    .AllowAnonymous();

await app.RunAsync();

static RateLimitPartition<string> CreateSlidingPolicy(
    HttpContext httpContext,
    IConnectionMultiplexer? multiplexer,
    string policyName,
    int permitLimit,
    TimeSpan window)
{
    var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    if (multiplexer is not null)
    {
        return RedisRateLimitPartition.GetSlidingWindowRateLimiter(
            $"{policyName}:{key}",
            _ => new RedisSlidingWindowRateLimiterOptions
            {
                ConnectionMultiplexerFactory = () => multiplexer,
                PermitLimit = permitLimit,
                Window = window,
            });
    }

    return RateLimitPartition.GetSlidingWindowLimiter($"{policyName}:{key}", _ => new SlidingWindowRateLimiterOptions
    {
        PermitLimit = permitLimit,
        Window = window,
        SegmentsPerWindow = 4,
        QueueLimit = 0,
    });
}

public partial class Program;
