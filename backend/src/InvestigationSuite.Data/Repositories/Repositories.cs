using InvestigationSuite.Core.Contracts.Persistence;
using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace InvestigationSuite.Data.Repositories;

// All queries go through EF Core LINQ → parameterized SQL. No string-concatenated SQL anywhere (SQLi by construction).

internal sealed class UnitOfWork(InvestigationSuiteDbContext db) : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => db.SaveChangesAsync(cancellationToken);
}

internal sealed class CaseRepository(InvestigationSuiteDbContext db) : ICaseRepository
{
    public Task<InvestigationCase?> GetByIdAsync(Guid caseId, CancellationToken cancellationToken = default) =>
        db.Cases.Include(c => c.Members).FirstOrDefaultAsync(c => c.Id == caseId, cancellationToken);

    public Task<bool> IsMemberAsync(Guid caseId, Guid userId, CancellationToken cancellationToken = default) =>
        db.CaseMembers.AnyAsync(m => m.CaseId == caseId && m.UserId == userId, cancellationToken);

    public void Add(InvestigationCase newCase) => db.Cases.Add(newCase);
}

internal sealed class UserRepository(InvestigationSuiteDbContext db) : IUserRepository
{
    public Task<User?> GetByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default) =>
        db.Users.Include(u => u.Roles).ThenInclude(r => r.Role).FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

    public Task<User?> GetByIdAsync(Guid userId, CancellationToken cancellationToken = default) =>
        db.Users.Include(u => u.Roles).ThenInclude(r => r.Role).FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

    public void Add(User user) => db.Users.Add(user);
}

internal sealed class AuditLog(InvestigationSuiteDbContext db) : IAuditLog
{
    public async Task AppendAsync(AuditEntry entry, CancellationToken cancellationToken = default)
    {
        db.AuditEntries.Add(entry);
        await db.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
    }

    public async Task<string> GetLatestHashAsync(CancellationToken cancellationToken = default) =>
        await db.AuditEntries.OrderByDescending(a => a.Id).Select(a => a.Hash).FirstOrDefaultAsync(cancellationToken).ConfigureAwait(false)
        ?? AuditEntry.GenesisHash;
}
