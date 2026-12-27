namespace InkyPinkyTech.SharedKernel.Security;

public static class SafeOutboundHttpClientExtensions
{
    public static IHttpClientBuilder AddSafeOutboundHttpClient(this IServiceCollection services, string name)
    {
        return services.AddHttpClient(name)
            .ConfigurePrimaryHttpMessageHandler(() => CreateSafeHandler());
    }

    public static SocketsHttpHandler CreateSafeHandler()
    {
        return new SocketsHttpHandler
        {
            AllowAutoRedirect = false,
            UseCookies = false,
            ConnectCallback = ConnectSafelyAsync,
        };
    }

    public static bool IsBlockedIpAddress(IPAddress address)
    {
        if (address.IsIPv4MappedToIPv6)
        {
            address = address.MapToIPv4();
        }

        if (IPAddress.IsLoopback(address))
        {
            return true;
        }

        if (address.AddressFamily == AddressFamily.InterNetwork)
        {
            var bytes = address.GetAddressBytes();
            return bytes[0] switch
            {
                0 => true, // 0.0.0.0/8
                10 => true, // 10.0.0.0/8 (RFC 1918)
                100 when bytes[1] is >= 64 and <= 127 => true, // 100.64.0.0/10 (CGNAT)
                127 => true, // 127.0.0.0/8 (Loopback)
                169 when bytes[1] == 254 => true, // 169.254.0.0/16 (Link-local & Cloud IMDS)
                172 when bytes[1] is >= 16 and <= 31 => true, // 172.16.0.0/12 (RFC 1918)
                192 when bytes[1] == 168 => true, // 192.168.0.0/16 (RFC 1918)
                >= 224 => true, // Multicast & Reserved
                _ => false,
            };
        }

        if (address.AddressFamily == AddressFamily.InterNetworkV6)
        {
            if (address.Equals(IPAddress.IPv6Any) ||
                address.Equals(IPAddress.IPv6Loopback) ||
                address.IsIPv6LinkLocal ||
                address.IsIPv6SiteLocal ||
                address.IsIPv6Multicast)
            {
                return true;
            }

            var bytes = address.GetAddressBytes();
            // fc00::/7 (Unique Local Address)
            return (bytes[0] & 0xFE) == 0xFC;
        }

        return true;
    }

    public static async ValueTask<Stream> ConnectSafelyAsync(
        SocketsHttpConnectionContext context,
        CancellationToken cancellationToken)
    {
        if (context.DnsEndPoint.Port != 443)
        {
            throw new HttpRequestException($"Outbound connections are restricted to HTTPS port 443 (attempted port {context.DnsEndPoint.Port}).");
        }

        var addresses = await Dns.GetHostAddressesAsync(context.DnsEndPoint.Host, cancellationToken);
        if (addresses.Length == 0)
        {
            throw new HttpRequestException($"Unable to resolve host '{context.DnsEndPoint.Host}'.");
        }

        foreach (var address in addresses)
        {
            if (IsBlockedIpAddress(address))
            {
                throw new HttpRequestException($"Blocked outbound connection to disallowed IP address '{address}' for host '{context.DnsEndPoint.Host}'.");
            }
        }

        var socket = new Socket(SocketType.Stream, ProtocolType.Tcp)
        {
            NoDelay = true,
        };

        try
        {
            await socket.ConnectAsync(addresses, context.DnsEndPoint.Port, cancellationToken);
            return new NetworkStream(socket, ownsSocket: true);
        }
        catch
        {
            socket.Dispose();
            throw;
        }
    }
}
