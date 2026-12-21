using System.Text.RegularExpressions;

namespace InvestigationSuite.Core.Domain.Common;

/// <summary>Small invariant helpers. Kept in Core so the domain validates itself regardless of the caller.</summary>
public static partial class Guard
{
    public static string NotBlank(string? value, string name, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new DomainException($"{name} is required.");
        }

        var trimmed = value.Trim();
        if (trimmed.Length > maxLength)
        {
            throw new DomainException($"{name} must be at most {maxLength} characters.");
        }

        return trimmed;
    }

    /// <summary>A SHA-256 digest is exactly 64 hex characters. Stored lowercase so equality is a plain string compare.</summary>
    public static string Sha256Hex(string? value, string name)
    {
        if (value is null || !Sha256Regex().IsMatch(value))
        {
            throw new DomainException($"{name} must be a 64-character hex SHA-256 digest.");
        }

        return value.ToLowerInvariant();
    }

    public static DateTimeOffset Utc(DateTimeOffset value, string name)
    {
        if (value.Offset != TimeSpan.Zero)
        {
            throw new DomainException($"{name} must be in UTC.");
        }

        return value;
    }

    [GeneratedRegex("^[0-9a-fA-F]{64}$")]
    private static partial Regex Sha256Regex();
}
