namespace InvestigationSuite.Core.Domain.Common;

/// <summary>Thrown when an operation would break a domain invariant. The API maps it to HTTP 400/409.</summary>
public sealed class DomainException(string message) : Exception(message);
