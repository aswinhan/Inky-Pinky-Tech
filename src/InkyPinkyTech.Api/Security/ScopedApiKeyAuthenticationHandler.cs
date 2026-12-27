namespace InkyPinkyTech.Api.Security;

public sealed class ScopedApiKeyOptions : AuthenticationSchemeOptions
{
    public const string SchemeName = "ScopedApiKey";

    public string SigningSecret { get; set; } = string.Empty;

    public Dictionary<string, string> HashedKeysById { get; set; } = new(StringComparer.Ordinal);
}

public sealed class ScopedApiKeyAuthenticationHandler(
    IOptionsMonitor<ScopedApiKeyOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IDistributedCache distributedCache)
    : AuthenticationHandler<ScopedApiKeyOptions>(options, logger, encoder)
{
    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(HeaderNames.ApiKey, out var rawHeader))
        {
            return AuthenticateResult.NoResult();
        }

        var token = rawHeader.ToString().Trim();
        var separatorIndex = token.IndexOf('.', StringComparison.Ordinal);
        if (separatorIndex <= 0 || separatorIndex == token.Length - 1)
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "api_key_malformed"));
            return AuthenticateResult.Fail("Malformed API key format.");
        }

        var keyId = token[..separatorIndex];
        var providedSecret = token[(separatorIndex + 1)..];

        if (!Options.HashedKeysById.TryGetValue(keyId, out var expectedHashHex))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "api_key_unknown"));
            return AuthenticateResult.Fail("Unknown API key.");
        }

        // Redis L2-only revocation check (zero stale L1 window)
        var revokedFlag = await distributedCache.GetStringAsync(CacheKeys.ApiKeyRevoked(keyId), Context.RequestAborted);
        if (string.Equals(revokedFlag, "1", StringComparison.Ordinal))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "api_key_revoked"));
            return AuthenticateResult.Fail("API key has been revoked.");
        }

        var signingKeyBytes = Encoding.UTF8.GetBytes(Options.SigningSecret);
        var providedBytes = Encoding.UTF8.GetBytes(providedSecret);
        var computedHash = HMACSHA256.HashData(signingKeyBytes, providedBytes);
        var expectedHash = Convert.FromHexString(expectedHashHex);

        if (!CryptographicOperations.FixedTimeEquals(computedHash, expectedHash))
        {
            PlatformMeters.SecurityRejections.Add(1, new KeyValuePair<string, object?>("reason", "api_key_invalid"));
            return AuthenticateResult.Fail("Invalid API key.");
        }

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, $"apikey:{keyId}"),
            new Claim("key_id", keyId),
            new Claim("auth_method", ScopedApiKeyOptions.SchemeName),
        };

        var identity = new ClaimsIdentity(claims, Scheme.Name);
        var principal = new ClaimsPrincipal(identity);
        return AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme.Name));
    }
}
