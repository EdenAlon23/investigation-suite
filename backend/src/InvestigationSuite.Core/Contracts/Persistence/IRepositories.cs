using InvestigationSuite.Core.Domain.Entities;

namespace InvestigationSuite.Core.Contracts.Persistence;

// Contracts only. Implementations live in InvestigationSuite.Data; Services depend on these interfaces.
// WHY: Services stay testable with fakes, and swapping persistence never touches business logic (DIP).
// Repositories are per aggregate root (Case, User), not per table.

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

public interface ICaseRepository
{
    Task<InvestigationCase?> GetByIdAsync(Guid caseId, CancellationToken cancellationToken = default);
    Task<bool> IsMemberAsync(Guid caseId, Guid userId, CancellationToken cancellationToken = default);
    void Add(InvestigationCase newCase);
}

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default);
    Task<User?> GetByIdAsync(Guid userId, CancellationToken cancellationToken = default);
    void Add(User user);
}

/// <summary>Append-only by contract: there is deliberately no Update or Delete.</summary>
public interface IAuditLog
{
    Task AppendAsync(AuditEntry entry, CancellationToken cancellationToken = default);
    Task<string> GetLatestHashAsync(CancellationToken cancellationToken = default);
}
