namespace InkyPinkyTech.SharedKernel.Messaging;

public sealed class OutboxMessage
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string TenantId { get; init; }

    public required string Type { get; init; }

    public required string Payload { get; init; }

    public required DateTimeOffset OccurredOnUtc { get; init; }

    public DateTimeOffset? ProcessedOnUtc { get; set; }

    public int RetryCount { get; set; }

    public string? Error { get; set; }
}

public sealed class InboxMessage
{
    public required Guid MessageId { get; init; }

    public required string TenantId { get; init; }

    public required string ConsumerName { get; init; }

    public required DateTimeOffset ProcessedOnUtc { get; init; }
}
