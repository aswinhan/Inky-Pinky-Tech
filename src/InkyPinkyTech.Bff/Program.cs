using InkyPinkyTech.Bff.Auth;
using InkyPinkyTech.Bff.Middleware;
using InkyPinkyTech.Bff.Proxy;
using InkyPinkyTech.Bff.Seo;

var builder = WebApplication.CreateBuilder(args);

builder.AddServiceDefaults();
builder.Services.AddProductionRuntime(builder.Configuration, builder.Environment, "InkyPinkyTech.Bff");

// Distributed cache (Redis L2 when configured; memory fallback for local dev/tests)
var redisConnectionString = builder.Configuration.GetConnectionString("redis");
if (!string.IsNullOrWhiteSpace(redisConnectionString))
{
    builder.Services.AddStackExchangeRedisCache(options =>
    {
        options.Configuration = redisConnectionString;
        options.InstanceName = "inkypinky:bff:";
    });
}
else
{
    builder.Services.AddDistributedMemoryCache();
}

builder.Services.AddHybridCache();
builder.Services.AddSingleton<ITicketStore, DistributedTicketStore>();
builder.Services.AddSingleton<ISeoMetadataProvider, CachedSeoMetadataProvider>();

// Open-Source Cookie + OIDC + Apache 2.0 Access Token Management (ZERO commercial Duende.BFF)
builder.Services.AddOptions<CookieAuthenticationOptions>(CookieAuthenticationDefaults.AuthenticationScheme)
    .Configure<ITicketStore>(static (options, ticketStore) =>
    {
        options.Cookie.Name = BffConstants.SessionCookieName;
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.Path = "/";
        options.SlidingExpiration = true;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SessionStore = ticketStore;
        options.Events = new CookieAuthenticationEvents
        {
            OnCheckSlidingExpiration = static context =>
            {
                if (context.HttpContext.Items.ContainsKey(BffAuthEndpoints.DisableSlidingKey))
                {
                    context.ShouldRenew = false;
                }

                return Task.CompletedTask;
            },
        };
    });

builder.Services.AddAuthentication(static options =>
    {
        options.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = OpenIdConnectDefaults.AuthenticationScheme;
        options.DefaultSignOutScheme = OpenIdConnectDefaults.AuthenticationScheme;
    })
    .AddCookie()
    .AddOpenIdConnect(OpenIdConnectDefaults.AuthenticationScheme, options =>
    {
        options.Authority = builder.Configuration["Oidc:Authority"] ?? "https://localhost:7001";
        options.ClientId = builder.Configuration["Oidc:ClientId"] ?? "inkypinky-bff";
        options.ClientSecret = builder.Configuration["Oidc:ClientSecret"];
        options.ResponseType = OpenIdConnectResponseType.Code;
        options.UsePkce = true;
        options.SaveTokens = true;
        options.GetClaimsFromUserInfoEndpoint = true;
        options.MapInboundClaims = false;

        options.Scope.Clear();
        options.Scope.Add("openid");
        options.Scope.Add("profile");
        options.Scope.Add("email");
        options.Scope.Add("offline_access");
    });

builder.Services.AddOpenIdConnectAccessTokenManagement();
builder.Services.AddAuthorization();

// YARP Reverse Proxy with Service Discovery & Cookie-stripping Bearer transforms
builder.Services.AddReverseProxy()
    .LoadFromConfig(builder.Configuration.GetSection("ReverseProxy"))
    .AddServiceDiscoveryDestinationResolver()
    .AddTransforms(static transformBuilderContext =>
    {
        transformBuilderContext.AddRequestTransform(BffProxyTransforms.ApplyRequestTransformAsync);
    });

var app = builder.Build();

app.UseSecurityHeaders();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = static context =>
    {
        if (context.Context.Request.Path.StartsWithSegments("/assets", StringComparison.OrdinalIgnoreCase))
        {
            context.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        }
        else if (context.Context.Request.Path.Equals("/index.html", StringComparison.OrdinalIgnoreCase))
        {
            context.Context.Response.Headers.CacheControl = "no-cache";
        }
    },
});

app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<BffAntiForgeryMiddleware>();

app.MapDefaultEndpoints();
app.MapBffAuthEndpoints();
app.MapReverseProxy();

// Dynamic SEO HTML injection for public content routes
app.UseMiddleware<DynamicSeoHtmlMiddleware>();

// SPA fallback for /admin and other non-API routes (no-store for admin)
app.MapFallback(static async context =>
{
    if (context.Request.Path.StartsWithSegments("/admin", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.Headers.CacheControl = "no-store";
    }

    context.Response.ContentType = "text/html; charset=utf-8";
    var indexPath = Path.Combine(context.RequestServices.GetRequiredService<IWebHostEnvironment>().WebRootPath ?? "wwwroot", "index.html");
    if (File.Exists(indexPath))
    {
        await context.Response.SendFileAsync(indexPath, context.RequestAborted);
    }
    else
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
    }
});

await app.RunAsync();

public partial class Program;
