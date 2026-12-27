using Yarp.ReverseProxy.Transforms;

namespace InkyPinkyTech.UnitTests;

public sealed class BffSecurityTests
{
    [Theory]
    [InlineData("/api/v1/publishing/posts")]
    [InlineData("/bff/user")]
    public async Task AntiForgeryMiddleware_Should_Return_403_When_Csrf_Header_Missing(string path)
    {
        var nextCalled = false;
        var middleware = new BffAntiForgeryMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext();
        context.Request.Path = path;
        context.Response.Body = new MemoryStream();

        await middleware.InvokeAsync(context);

        Assert.False(nextCalled);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
    }

    [Fact]
    public async Task AntiForgeryMiddleware_Should_Allow_Request_With_Valid_Csrf_Header()
    {
        var nextCalled = false;
        var middleware = new BffAntiForgeryMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext();
        context.Request.Path = "/bff/user";
        context.Request.Headers[HeaderNames.Csrf] = BffConstants.CsrfExpectedValue;

        await middleware.InvokeAsync(context);

        Assert.True(nextCalled);
    }

    [Fact]
    public async Task AntiForgeryMiddleware_Should_Allow_TopLevel_Login_Without_Csrf_Header()
    {
        var nextCalled = false;
        var middleware = new BffAntiForgeryMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext();
        context.Request.Path = "/bff/login";

        await middleware.InvokeAsync(context);

        Assert.True(nextCalled);
    }

    [Theory]
    [InlineData("https://evil.test", "/admin")]
    [InlineData("//evil.test/steal", "/admin")]
    [InlineData("/\\evil.test", "/admin")]
    [InlineData("", "/admin")]
    [InlineData("/admin/posts", "/admin/posts")]
    public void SanitizeReturnUrl_Should_Block_Open_Redirects(string input, string expected)
    {
        Assert.Equal(expected, BffAuthEndpoints.SanitizeReturnUrl(input));
    }

    [Fact]
    public void BuildUserClaims_Should_Include_LogoutUrl_With_Sid_And_Expected_Claims()
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity(
        [
            new Claim("sub", "user-123"),
            new Claim("name", "Aswin"),
            new Claim("email", "aswin@inkypinky.tech"),
            new Claim(BffConstants.TenantIdClaimType, "InkyPinkyTech"),
            new Claim(BffConstants.RoleClaimType, RoleNames.TenantAdmin),
            new Claim(BffConstants.SessionIdClaimType, "sid-abc"),
        ], "cookie"));

        var claims = BffAuthEndpoints.BuildUserClaims(principal);

        Assert.Contains(claims, c => c.Type == "sub" && c.Value == "user-123");
        Assert.Contains(claims, c => c.Type == BffConstants.RoleClaimType && c.Value == RoleNames.TenantAdmin);
        Assert.Contains(claims, c => c.Type == BffConstants.LogoutUrlClaimType && c.Value == "/bff/logout?sid=sid-abc");
    }

    [Fact]
    public async Task ProxyTransform_Should_Strip_Cookie_And_Client_Authorization_And_Reject_Protected_Api_Without_Token()
    {
        var httpContext = new DefaultHttpContext();
        httpContext.Request.Path = "/api/v1/admin/posts";
        httpContext.Response.Body = new MemoryStream();

        var proxyRequest = new HttpRequestMessage(HttpMethod.Get, "https://api/api/v1/admin/posts");
        proxyRequest.Headers.Add("Cookie", $"{BffConstants.SessionCookieName}=secret-session");
        proxyRequest.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", "spoofed-token");

        var transformContext = new RequestTransformContext
        {
            HttpContext = httpContext,
            ProxyRequest = proxyRequest,
            DestinationPrefix = "https://api",
            Path = httpContext.Request.Path,
        };

        await BffProxyTransforms.ApplyRequestTransformAsync(transformContext);

        Assert.False(proxyRequest.Headers.Contains("Cookie"));
        Assert.Null(proxyRequest.Headers.Authorization);
        Assert.Equal(StatusCodes.Status401Unauthorized, httpContext.Response.StatusCode);
    }
}
