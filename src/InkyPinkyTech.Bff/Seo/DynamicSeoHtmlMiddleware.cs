namespace InkyPinkyTech.Bff.Seo;

public sealed record SeoPageMetadata(
    string Title,
    string Description,
    string CanonicalUrl,
    string? OgImageUrl = null,
    string? OgType = "website",
    string? AuthorName = null,
    string? AuthorUrl = null,
    DateTimeOffset? PublishedAtUtc = null,
    string? NoscriptSummary = null);

public interface ISeoMetadataProvider
{
    ValueTask<SeoPageMetadata?> GetMetadataAsync(PathString path, CancellationToken cancellationToken);
}

public sealed class CachedSeoMetadataProvider(HybridCache hybridCache, IConfiguration configuration) : ISeoMetadataProvider
{
    public async ValueTask<SeoPageMetadata?> GetMetadataAsync(PathString path, CancellationToken cancellationToken)
    {
        var tenantId = configuration["Tenancy:DefaultTenantId"] ?? "InkyPinkyTech";
        var routeKey = path.HasValue ? path.Value.TrimEnd('/').ToLowerInvariant() : "/";
        if (string.IsNullOrEmpty(routeKey))
        {
            routeKey = "/";
        }

        var cacheKey = CacheKeys.SeoMetadata(tenantId, routeKey);
        return await hybridCache.GetOrCreateAsync<SeoPageMetadata?>(
            cacheKey,
            _ => ValueTask.FromResult<SeoPageMetadata?>(null),
            new HybridCacheEntryOptions
            {
                Expiration = TimeSpan.FromMinutes(10),
                LocalCacheExpiration = TimeSpan.FromMinutes(1),
            },
            cancellationToken: cancellationToken);
    }
}

public sealed class DynamicSeoHtmlMiddleware(
    RequestDelegate next,
    ISeoMetadataProvider seoMetadataProvider,
    IWebHostEnvironment environment,
    IConfiguration configuration)
{
    private const string FallbackHtml = """
        <!doctype html>
        <html lang="en">
          <head>
            <meta charset="utf-8" />
            <title>Inky Pinky Tech</title>
          </head>
          <body>
            <div id="root"></div>
          </body>
        </html>
        """;

    public static bool IsPublicContentRoute(PathString path)
    {
        if (!path.HasValue || path.Value == "/")
        {
            return true;
        }

        var value = path.Value;
        return value.Equals("/about", StringComparison.OrdinalIgnoreCase) ||
            value.StartsWith("/posts/", StringComparison.OrdinalIgnoreCase) ||
            value.StartsWith("/series/", StringComparison.OrdinalIgnoreCase) ||
            value.StartsWith("/pages/", StringComparison.OrdinalIgnoreCase);
    }

    public static string InjectSeoTags(string baseHtml, SeoPageMetadata metadata)
    {
        var encoder = HtmlEncoder.Default;
        var title = encoder.Encode(metadata.Title);
        var description = encoder.Encode(metadata.Description);
        var canonical = encoder.Encode(metadata.CanonicalUrl);
        var ogType = encoder.Encode(string.IsNullOrWhiteSpace(metadata.OgType) ? "website" : metadata.OgType);

        var headBuilder = new System.Text.StringBuilder();
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta name=\"description\" content=\"{description}\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<link rel=\"canonical\" href=\"{canonical}\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta property=\"og:title\" content=\"{title}\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta property=\"og:description\" content=\"{description}\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta property=\"og:type\" content=\"{ogType}\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta property=\"og:url\" content=\"{canonical}\" />");
        headBuilder.AppendLine("<meta name=\"twitter:card\" content=\"summary_large_image\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta name=\"twitter:title\" content=\"{title}\" />");
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta name=\"twitter:description\" content=\"{description}\" />");

        if (!string.IsNullOrWhiteSpace(metadata.OgImageUrl))
        {
            var ogImage = encoder.Encode(metadata.OgImageUrl);
            headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta property=\"og:image\" content=\"{ogImage}\" />");
            headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<meta name=\"twitter:image\" content=\"{ogImage}\" />");
        }

        var jsonLd = BuildJsonLd(metadata);
        // Prevent script-tag breakout XSS inside <script type="application/ld+json">
        var safeJsonLd = jsonLd.Replace("</script", "<\\/script", StringComparison.OrdinalIgnoreCase);
        headBuilder.AppendLine(System.Globalization.CultureInfo.InvariantCulture, $"<script type=\"application/ld+json\">{safeJsonLd}</script>");

        var html = baseHtml;
        var titleStart = html.IndexOf("<title>", StringComparison.OrdinalIgnoreCase);
        var titleEnd = html.IndexOf("</title>", StringComparison.OrdinalIgnoreCase);
        if (titleStart >= 0 && titleEnd > titleStart)
        {
            html = string.Concat(
                html.AsSpan(0, titleStart),
                $"<title>{title}</title>",
                html.AsSpan(titleEnd + "</title>".Length));
        }

        var headCloseIndex = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
        if (headCloseIndex >= 0)
        {
            html = html.Insert(headCloseIndex, headBuilder.ToString());
        }

        if (!string.IsNullOrWhiteSpace(metadata.NoscriptSummary))
        {
            var encodedSummary = encoder.Encode(metadata.NoscriptSummary);
            var bodyCloseIndex = html.IndexOf("</body>", StringComparison.OrdinalIgnoreCase);
            if (bodyCloseIndex >= 0)
            {
                html = html.Insert(bodyCloseIndex, $"<noscript><article>{encodedSummary}</article></noscript>\n");
            }
        }

        return html;
    }

    private static string BuildJsonLd(SeoPageMetadata metadata)
    {
        var graph = new List<object>();

        var authorName = string.IsNullOrWhiteSpace(metadata.AuthorName) ? "Inky Pinky Tech" : metadata.AuthorName;
        var authorUrl = string.IsNullOrWhiteSpace(metadata.AuthorUrl) ? metadata.CanonicalUrl : metadata.AuthorUrl;

        graph.Add(new Dictionary<string, object?>(StringComparer.Ordinal)
        {
            ["@type"] = "Person",
            ["name"] = authorName,
            ["url"] = authorUrl,
        });

        graph.Add(new Dictionary<string, object?>(StringComparer.Ordinal)
        {
            ["@type"] = "BlogPosting",
            ["headline"] = metadata.Title,
            ["description"] = metadata.Description,
            ["mainEntityOfPage"] = metadata.CanonicalUrl,
            ["image"] = metadata.OgImageUrl,
            ["datePublished"] = metadata.PublishedAtUtc?.ToString("O"),
            ["author"] = new Dictionary<string, object?>(StringComparer.Ordinal)
            {
                ["@type"] = "Person",
                ["name"] = authorName,
                ["url"] = authorUrl,
            },
        });

        return JsonSerializer.Serialize(new Dictionary<string, object>(StringComparer.Ordinal)
        {
            ["@context"] = "https://schema.org",
            ["@graph"] = graph,
        });
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (!HttpMethods.IsGet(context.Request.Method) || !IsPublicContentRoute(context.Request.Path))
        {
            await next(context);
            return;
        }

        var indexPath = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "index.html");
        var baseHtml = File.Exists(indexPath)
            ? await File.ReadAllTextAsync(indexPath, context.RequestAborted)
            : FallbackHtml;

        SeoPageMetadata? metadata = null;
        try
        {
            metadata = await seoMetadataProvider.GetMetadataAsync(context.Request.Path, context.RequestAborted);
        }
        catch (Exception)
        {
            // Degrade gracefully on cache/API miss.
            PlatformMeters.SeoInjections.Add(1, new KeyValuePair<string, object?>("outcome", "fallback"));
        }

        metadata ??= new SeoPageMetadata(
            Title: configuration["Site:Title"] ?? "Inky Pinky Tech",
            Description: configuration["Site:Description"] ?? "Engineering notes, architecture deep dives, and interactive guides.",
            CanonicalUrl: $"{context.Request.Scheme}://{context.Request.Host}{context.Request.Path}");

        var rendered = InjectSeoTags(baseHtml, metadata);
        PlatformMeters.SeoInjections.Add(1, new KeyValuePair<string, object?>("outcome", "injected"));

        context.Response.ContentType = "text/html; charset=utf-8";
        context.Response.Headers.CacheControl = "public, max-age=60, stale-while-revalidate=300";
        await context.Response.WriteAsync(rendered, context.RequestAborted);
    }
}
