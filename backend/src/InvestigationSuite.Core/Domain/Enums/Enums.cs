namespace InvestigationSuite.Core.Domain.Enums;

// Stored as strings in PostgreSQL (see Data configurations).
// WHY strings, not ints: an auditor reading the raw table sees "Sealed", not 3, and reordering the enum can't corrupt data.

public enum CaseStatus { Open, Active, Suspended, Closed, Archived }

/// <summary>Drives need-to-know. Restricted cases are visible only to explicit members, never by global role alone.</summary>
public enum CaseClassification { Internal, Restricted, Secret }

/// <summary>Per-case role (who may do what inside ONE case). Global roles live in <see cref="Entities.Role"/>.</summary>
public enum CaseMemberRole { Lead, Investigator, Analyst, Viewer }

public enum EvidenceType
{
    DiskImage, MemoryImage, MobileExtraction, File, Document, BankStatement,
    BlockchainExport, Log, NetworkCapture, BrowserArtifact, Other
}

public enum EvidenceStatus { Registered, Verified, Sealed, Released }

public enum CustodyAction { Acquired, Registered, Accessed, Verified, Transferred, Exported, Sealed, Released }

/// <summary>Anything an investigation links together. Modules A–D all produce these.</summary>
public enum EntityKind
{
    Person, Organization, CryptoWallet, BankAccount, Phone, Email, IpAddress, Device,
    Exchange, MoneyServiceBusiness, Transaction, Other
}

public enum RelationshipType
{
    TransferredTo, Owns, Controls, CommunicatedWith, AssociatedWith, DepositedTo, WithdrewFrom, SameAs
}

/// <summary>Which part of the suite produced a fact. Lets the case file show provenance per module.</summary>
public enum SourceModule { Manual, ChainTrace, BankStatement, Timeline, EntityExtractor }
