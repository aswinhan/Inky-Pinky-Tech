namespace InkyPinkyTech.UnitTests;

public sealed class DynamicSeoHtmlMiddlewareTests
{
    [Fact]
    public void InjectSeoTags_Should_Escape_Script_Breakout_In_JsonLd_And_Include_Person_Graph()
    {
        const string baseHtml = "<!doctype html><html><head><title>Default</title></head><body><div id=\"root\"></div></body></html>";
        var metadata = new SeoPageMetadata(
            Title: "Hello </script><script>alert(1)</script>",
            Description: "Deep dive \"with\" <quotes>",
            CanonicalUrl: "https://inkypinky.tech/posts/hello",
            OgImageUrl: "https://inkypinky.tech/img/hello.webp",
            OgType: "article",
            AuthorName: "Aswin",
            AuthorUrl: "https://inkypinky.tech/about",
            NoscriptSummary: "<img src=x onerror=alert(1)>");

        var rendered = DynamicSeoHtmlMiddleware.InjectSeoTags(baseHtml, metadata);

        Assert.DoesNotContain("</script><script>alert(1)</script>", rendered, StringComparison.OrdinalIgnoreCase);
        Assert.True(
            rendered.Contains("<\\/script", StringComparison.OrdinalIgnoreCase) ||
            rendered.Contains("\\u003C/script", StringComparison.OrdinalIgnoreCase),
            "JSON-LD script breakout sequence must be escaped.");
        Assert.Contains("\"@type\":\"Person\"", rendered, StringComparison.Ordinal);
        Assert.Contains("\"@type\":\"BlogPosting\"", rendered, StringComparison.Ordinal);
        Assert.Contains("og:title", rendered, StringComparison.Ordinal);
        Assert.Contains("<noscript><article>&lt;img", rendered, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("/", true)]
    [InlineData("/about", true)]
    [InlineData("/posts/dotnet-10", true)]
    [InlineData("/series/clean-slice", true)]
    [InlineData("/pages/uses", true)]
    [InlineData("/admin", false)]
    [InlineData("/admin/posts", false)]
    [InlineData("/api/v1/publishing/posts", false)]
    public void IsPublicContentRoute_Should_Match_Expected_Routes(string path, bool expected)
    {
        Assert.Equal(expected, DynamicSeoHtmlMiddleware.IsPublicContentRoute(new PathString(path)));
    }
}
