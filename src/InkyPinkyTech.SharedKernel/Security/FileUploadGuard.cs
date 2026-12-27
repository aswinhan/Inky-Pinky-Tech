using InkyPinkyTech.SharedKernel.Primitives;

namespace InkyPinkyTech.SharedKernel.Security;

public sealed record ValidatedUpload(string StorageKey, string ContentType, byte[] Content);

public static class FileUploadGuard
{
    public const int MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".png",
        ".jpg",
        ".jpeg",
        ".webp",
        ".gif",
        ".svg",
    };

    private static readonly HashSet<string> AllowedSvgElements = new(StringComparer.OrdinalIgnoreCase)
    {
        "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
        "title", "desc", "defs", "linearGradient", "radialGradient", "stop", "clipPath",
    };

    private static readonly HashSet<string> AllowedSvgAttributes = new(StringComparer.OrdinalIgnoreCase)
    {
        "xmlns", "viewBox", "width", "height", "fill", "stroke", "stroke-width", "stroke-linecap",
        "stroke-linejoin", "d", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2",
        "points", "transform", "opacity", "id", "offset", "stop-color", "stop-opacity", "clip-path",
        "class", "role", "aria-label", "aria-hidden",
    };

    public static Result<ValidatedUpload> Validate(string originalFileName, ReadOnlySpan<byte> content)
    {
        if (string.IsNullOrWhiteSpace(originalFileName))
        {
            return Result.Failure<ValidatedUpload>(Error.Validation("media.invalid_name", "File name is required."));
        }

        if (content.IsEmpty)
        {
            return Result.Failure<ValidatedUpload>(Error.Validation("media.empty_file", "Uploaded file is empty."));
        }

        if (content.Length > MaxFileSizeBytes)
        {
            return Result.Failure<ValidatedUpload>(
                Error.Validation("media.file_too_large", $"File exceeds the maximum allowed size of {MaxFileSizeBytes / (1024 * 1024)} MB."));
        }

        var extension = Path.GetExtension(originalFileName);
        if (!AllowedExtensions.Contains(extension))
        {
            return Result.Failure<ValidatedUpload>(
                Error.Validation("media.unsupported_extension", $"File extension '{extension}' is not allowed."));
        }

        var storageKey = $"{Guid.CreateVersion7():N}{extension.ToLowerInvariant()}";

        if (extension.Equals(".svg", StringComparison.OrdinalIgnoreCase))
        {
            var sanitized = SanitizeSvg(content);
            if (sanitized.IsFailure)
            {
                return Result.Failure<ValidatedUpload>(sanitized.Error);
            }

            return Result.Success(new ValidatedUpload(storageKey, "image/svg+xml", sanitized.Value));
        }

        var detectedContentType = DetectImageMimeType(content);
        if (detectedContentType is null)
        {
            return Result.Failure<ValidatedUpload>(
                Error.Validation("media.invalid_magic_bytes", "File content does not match a valid image signature."));
        }

        if (!ExtensionMatchesContentType(extension, detectedContentType))
        {
            return Result.Failure<ValidatedUpload>(
                Error.Validation("media.mime_mismatch", "File extension does not match its detected binary signature."));
        }

        return Result.Success(new ValidatedUpload(storageKey, detectedContentType, content.ToArray()));
    }

    public static Result<byte[]> SanitizeSvg(ReadOnlySpan<byte> rawSvg)
    {
        var xmlText = Encoding.UTF8.GetString(rawSvg);
        var settings = new XmlReaderSettings
        {
            DtdProcessing = DtdProcessing.Prohibit,
            XmlResolver = null,
            IgnoreComments = true,
            IgnoreProcessingInstructions = true,
            MaxCharactersFromEntities = 1024,
            MaxCharactersInDocument = MaxFileSizeBytes,
        };

        try
        {
            using var stringReader = new StringReader(xmlText);
            using var xmlReader = XmlReader.Create(stringReader, settings);
            var doc = new XmlDocument { XmlResolver = null };
            doc.Load(xmlReader);

            if (doc.DocumentElement is null || !doc.DocumentElement.LocalName.Equals("svg", StringComparison.OrdinalIgnoreCase))
            {
                return Result.Failure<byte[]>(Error.Validation("media.invalid_svg", "SVG document must have an <svg> root element."));
            }

            SanitizeNode(doc.DocumentElement);

            using var memoryStream = new MemoryStream();
            using (var xmlWriter = XmlWriter.Create(memoryStream, new XmlWriterSettings
            {
                Encoding = new UTF8Encoding(encoderShouldEmitUTF8Identifier: false),
                OmitXmlDeclaration = true,
                Indent = false,
            }))
            {
                doc.Save(xmlWriter);
            }

            return Result.Success(memoryStream.ToArray());
        }
        catch (XmlException)
        {
            return Result.Failure<byte[]>(Error.Validation("media.invalid_svg", "SVG markup is invalid or contains prohibited DTD/entities."));
        }
    }

    private static void SanitizeNode(XmlElement element)
    {
        if (element.Attributes is not null)
        {
            var attrsToRemove = new List<XmlAttribute>();
            foreach (XmlAttribute attr in element.Attributes)
            {
                var name = attr.Name;
                var value = attr.Value;

                var isEventHandler = name.StartsWith("on", StringComparison.OrdinalIgnoreCase);
                var isDisallowed = !AllowedSvgAttributes.Contains(name) &&
                    !AllowedSvgAttributes.Contains(attr.LocalName);
                var hasDangerousUri = value.Contains("javascript:", StringComparison.OrdinalIgnoreCase) ||
                    value.Contains("data:", StringComparison.OrdinalIgnoreCase) ||
                    value.Contains("vbscript:", StringComparison.OrdinalIgnoreCase);

                if (isEventHandler || isDisallowed || hasDangerousUri)
                {
                    attrsToRemove.Add(attr);
                }
            }

            foreach (var attr in attrsToRemove)
            {
                element.Attributes.Remove(attr);
            }
        }

        var childrenToRemove = new List<XmlNode>();
        foreach (XmlNode child in element.ChildNodes)
        {
            if (child is XmlElement childElement)
            {
                if (!AllowedSvgElements.Contains(childElement.LocalName))
                {
                    childrenToRemove.Add(childElement);
                    continue;
                }

                SanitizeNode(childElement);
            }
            else if (child is XmlComment or XmlProcessingInstruction or XmlCDataSection)
            {
                childrenToRemove.Add(child);
            }
        }

        foreach (var child in childrenToRemove)
        {
            element.RemoveChild(child);
        }
    }

    private static string? DetectImageMimeType(ReadOnlySpan<byte> bytes)
    {
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (bytes.Length >= 8 &&
            bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47 &&
            bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A)
        {
            return "image/png";
        }

        // JPEG: FF D8 FF
        if (bytes.Length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
        {
            return "image/jpeg";
        }

        // GIF: GIF87a or GIF89a
        if (bytes.Length >= 6 &&
            bytes[0] == (byte)'G' && bytes[1] == (byte)'I' && bytes[2] == (byte)'F' &&
            bytes[3] == (byte)'8' && (bytes[4] == (byte)'7' || bytes[4] == (byte)'9') &&
            bytes[5] == (byte)'a')
        {
            return "image/gif";
        }

        // WebP: RIFF....WEBP
        if (bytes.Length >= 12 &&
            bytes[0] == (byte)'R' && bytes[1] == (byte)'I' && bytes[2] == (byte)'F' && bytes[3] == (byte)'F' &&
            bytes[8] == (byte)'W' && bytes[9] == (byte)'E' && bytes[10] == (byte)'B' && bytes[11] == (byte)'P')
        {
            return "image/webp";
        }

        return null;
    }

    private static bool ExtensionMatchesContentType(string extension, string contentType)
    {
        return extension.ToLowerInvariant() switch
        {
            ".png" => contentType == "image/png",
            ".jpg" or ".jpeg" => contentType == "image/jpeg",
            ".gif" => contentType == "image/gif",
            ".webp" => contentType == "image/webp",
            _ => false,
        };
    }
}
