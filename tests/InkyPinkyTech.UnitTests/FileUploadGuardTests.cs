namespace InkyPinkyTech.UnitTests;

public sealed class FileUploadGuardTests
{
    private static readonly byte[] ValidPngHeader =
    [
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        0x00, 0x00, 0x00, 0x0D,
    ];

    [Fact]
    public void Validate_Should_Accept_Valid_Png_And_Generate_UuidV7_Key()
    {
        var result = FileUploadGuard.Validate("diagram.png", ValidPngHeader);

        Assert.True(result.IsSuccess);
        Assert.Equal("image/png", result.Value.ContentType);
        Assert.EndsWith(".png", result.Value.StorageKey, StringComparison.Ordinal);
        Assert.DoesNotContain("diagram", result.Value.StorageKey, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void Validate_Should_Reject_Spoofed_Png_With_Text_Payload()
    {
        var spoofed = Encoding.UTF8.GetBytes("<html><script>alert(1)</script></html>");

        var result = FileUploadGuard.Validate("avatar.png", spoofed);

        Assert.True(result.IsFailure);
        Assert.Equal("media.invalid_magic_bytes", result.Error.Code);
    }

    [Fact]
    public void Validate_Should_Strip_Script_And_Event_Handlers_From_Svg()
    {
        const string maliciousSvg = """
            <svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" viewBox="0 0 100 100">
              <script>alert('xss')</script>
              <circle cx="50" cy="50" r="40" onclick="evil()" fill="blue" />
              <foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><script>bad()</script></body></foreignObject>
            </svg>
            """;

        var result = FileUploadGuard.Validate("logo.svg", Encoding.UTF8.GetBytes(maliciousSvg));

        Assert.True(result.IsSuccess);
        var sanitized = Encoding.UTF8.GetString(result.Value.Content);
        Assert.DoesNotContain("<script", sanitized, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("onload", sanitized, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("onclick", sanitized, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("foreignObject", sanitized, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("<circle", sanitized, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void Validate_Should_Reject_Svg_With_Dtd_Xxe()
    {
        const string xxeSvg = """
            <?xml version="1.0"?>
            <!DOCTYPE svg [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
            <svg xmlns="http://www.w3.org/2000/svg">&xxe;</svg>
            """;

        var result = FileUploadGuard.Validate("xxe.svg", Encoding.UTF8.GetBytes(xxeSvg));

        Assert.True(result.IsFailure);
        Assert.Equal("media.invalid_svg", result.Error.Code);
    }

    [Fact]
    public void Validate_Should_Reject_Oversized_File()
    {
        var oversized = new byte[FileUploadGuard.MaxFileSizeBytes + 1];
        ValidPngHeader.CopyTo(oversized, 0);

        var result = FileUploadGuard.Validate("huge.png", oversized);

        Assert.True(result.IsFailure);
        Assert.Equal("media.file_too_large", result.Error.Code);
    }
}
