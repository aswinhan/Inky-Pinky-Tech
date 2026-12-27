using Microsoft.Extensions.Compliance.Redaction;

namespace InkyPinkyTech.SharedKernel.Observability;

public static class DataTaxonomy
{
    public static string TaxonomyName => typeof(DataTaxonomy).FullName!;

    public static DataClassification PrivateData => new(TaxonomyName, nameof(PrivateData));

    public static DataClassification SecretData => new(TaxonomyName, nameof(SecretData));
}

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class PrivateDataAttribute() : DataClassificationAttribute(DataTaxonomy.PrivateData);

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class SecretDataAttribute() : DataClassificationAttribute(DataTaxonomy.SecretData);

public sealed class PseudonymizingRedactor : Redactor
{
    private const string RedactedPrefix = "hmac:";

    public override int GetRedactedLength(ReadOnlySpan<char> input) =>
        RedactedPrefix.Length + 12;

    public override int Redact(ReadOnlySpan<char> source, Span<char> destination)
    {
        var byteCount = Encoding.UTF8.GetByteCount(source);
        Span<byte> utf8 = byteCount <= 256 ? stackalloc byte[byteCount] : new byte[byteCount];
        Encoding.UTF8.GetBytes(source, utf8);

        Span<byte> hash = stackalloc byte[32];
        SHA256.HashData(utf8, hash);

        var hex = Convert.ToHexString(hash[..6]);
        RedactedPrefix.AsSpan().CopyTo(destination);
        hex.AsSpan().CopyTo(destination[RedactedPrefix.Length..]);
        return RedactedPrefix.Length + hex.Length;
    }
}

public static class RedactionExtensions
{
    public static IServiceCollection AddPlatformRedaction(this IServiceCollection services)
    {
        services.AddRedaction(static builder =>
        {
            builder.SetRedactor<ErasingRedactor>(new DataClassificationSet(DataTaxonomy.SecretData));
            builder.SetRedactor<PseudonymizingRedactor>(new DataClassificationSet(DataTaxonomy.PrivateData));
        });

        return services;
    }
}
