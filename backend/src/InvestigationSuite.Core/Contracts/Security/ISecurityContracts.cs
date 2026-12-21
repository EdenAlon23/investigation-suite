namespace InvestigationSuite.Core.Contracts.Security;

/// <summary>Abstracts the clock so tests are deterministic and every timestamp comes from one UTC source.</summary>
public interface IClock
{
    DateTimeOffset UtcNow { get; }
}

/// <summary>Argon2id implementation lives in Services/Infrastructure; Core only knows the contract.</summary>
public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string encodedHash);
}

/// <summary>Streams evidence bytes through SHA-256 (never loads multi-GB images into memory).</summary>
public interface IEvidenceHasher
{
    Task<string> ComputeSha256Async(Stream content, CancellationToken cancellationToken = default);
}

/// <summary>The authenticated caller, resolved from the JWT by the API layer.</summary>
public interface ICurrentUser
{
    Guid? UserId { get; }
    bool IsInRole(string role);
}
