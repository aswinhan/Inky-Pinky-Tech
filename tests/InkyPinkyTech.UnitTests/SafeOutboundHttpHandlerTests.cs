namespace InkyPinkyTech.UnitTests;

public sealed class SafeOutboundHttpHandlerTests
{
    [Theory]
    [InlineData("127.0.0.1")]
    [InlineData("::1")]
    [InlineData("10.0.0.5")]
    [InlineData("172.16.0.1")]
    [InlineData("192.168.1.10")]
    [InlineData("169.254.169.254")]
    [InlineData("0.0.0.0")]
    public void IsBlockedIpAddress_Should_Block_Private_Loopback_And_Imds_Addresses(string ip)
    {
        var address = IPAddress.Parse(ip);
        Assert.True(SafeOutboundHttpClientExtensions.IsBlockedIpAddress(address));
    }

    [Fact]
    public void IsBlockedIpAddress_Should_Allow_Public_Ip()
    {
        var address = IPAddress.Parse("93.184.216.34");
        Assert.False(SafeOutboundHttpClientExtensions.IsBlockedIpAddress(address));
    }

    [Fact]
    public void CreateSafeHandler_Should_Disable_AutoRedirect_And_Cookies_And_Configure_ConnectCallback()
    {
        using var handler = SafeOutboundHttpClientExtensions.CreateSafeHandler();

        Assert.False(handler.AllowAutoRedirect);
        Assert.False(handler.UseCookies);
        Assert.NotNull(handler.ConnectCallback);
    }
}
