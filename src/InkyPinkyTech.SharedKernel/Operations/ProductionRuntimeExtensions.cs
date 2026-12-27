namespace InkyPinkyTech.SharedKernel.Operations;

public static class ProductionRuntimeExtensions
{
    public static IServiceCollection AddProductionRuntime(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment,
        string applicationName)
    {
        services.Configure<HostOptions>(options =>
        {
            options.ShutdownTimeout = TimeSpan.FromSeconds(30);
        });

        var dpBuilder = services.AddDataProtection()
            .SetApplicationName(applicationName);

        var blobUri = configuration["DataProtection:BlobUri"];
        var keyVaultKeyId = configuration["DataProtection:KeyVaultKeyId"];

        if (!environment.IsDevelopment() &&
            !string.IsNullOrWhiteSpace(blobUri) &&
            !string.IsNullOrWhiteSpace(keyVaultKeyId))
        {
            var credential = new DefaultAzureCredential();
            dpBuilder
                .PersistKeysToAzureBlobStorage(new Uri(blobUri), credential)
                .ProtectKeysWithAzureKeyVault(new Uri(keyVaultKeyId), credential);
        }

        return services;
    }
}
