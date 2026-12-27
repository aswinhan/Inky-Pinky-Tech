namespace InkyPinkyTech.SharedKernel.Primitives;

public static class ResultExtensions
{
    public static IResult ToProblem(this Result result, HttpContext? httpContext = null)
    {
        if (result.IsSuccess)
        {
            throw new InvalidOperationException("Cannot convert a successful result to ProblemDetails.");
        }

        var (statusCode, title, typeUri) = result.Error.Type switch
        {
            ErrorType.Validation => (
                StatusCodes.Status400BadRequest,
                "Bad Request",
                "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.1"),
            ErrorType.Unauthorized => (
                StatusCodes.Status401Unauthorized,
                "Unauthorized",
                "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.2"),
            ErrorType.Forbidden => (
                StatusCodes.Status403Forbidden,
                "Forbidden",
                "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.4"),
            ErrorType.NotFound => (
                StatusCodes.Status404NotFound,
                "Not Found",
                "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.5"),
            ErrorType.Conflict => (
                StatusCodes.Status409Conflict,
                "Conflict",
                "https://datatracker.ietf.org/doc/html/rfc9110#section-15.5.10"),
            ErrorType.TooManyRequests => (
                StatusCodes.Status429TooManyRequests,
                "Too Many Requests",
                "https://datatracker.ietf.org/doc/html/rfc6585#section-4"),
            _ => (
                StatusCodes.Status500InternalServerError,
                "Internal Server Error",
                "https://datatracker.ietf.org/doc/html/rfc9110#section-15.6.1"),
        };

        var extensions = new Dictionary<string, object?>(StringComparer.Ordinal)
        {
            ["errorCode"] = result.Error.Code,
        };

        if (httpContext is not null)
        {
            extensions["traceId"] = httpContext.TraceIdentifier;
        }

        return Results.Problem(
            title: title,
            detail: result.Error.Description,
            statusCode: statusCode,
            type: typeUri,
            extensions: extensions);
    }
}
