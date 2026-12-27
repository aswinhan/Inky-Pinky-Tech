namespace InkyPinkyTech.SharedKernel.Operations;

public static class PlatformMeters
{
    public const string MeterName = "InkyPinkyTech.Platform";

    private static readonly Meter Meter = new(MeterName, "1.0.0");

    public static readonly Counter<long> SecurityRejections = Meter.CreateCounter<long>(
        "inkypinky.security.rejections",
        unit: "{event}",
        description: "Count of security rejections (CSRF, SSRF, invalid upload, auth) with bounded tags.");

    public static readonly Counter<long> BffProxyRequests = Meter.CreateCounter<long>(
        "inkypinky.bff.proxy_requests",
        unit: "{request}",
        description: "Count of proxied API requests through the BFF.");

    public static readonly Counter<long> SeoInjections = Meter.CreateCounter<long>(
        "inkypinky.bff.seo_injections",
        unit: "{injection}",
        description: "Count of dynamic SEO head injections with bounded outcome tags.");
}
