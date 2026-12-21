namespace InvestigationSuite.Core.Domain.Common;

/// <summary>
/// Base for aggregate entities with a GUID key.
/// WHY Guid v7: time-ordered (inserts append to the B-tree instead of splitting random pages like v4),
/// generated client-side (no DB round trip), and not enumerable like int ids (defence-in-depth vs IDOR;
/// authorization is still the real control).
/// </summary>
public abstract class Entity
{
    public Guid Id { get; protected set; } = Guid.CreateVersion7();
}
