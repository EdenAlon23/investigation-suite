using InvestigationSuite.Core.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace InvestigationSuite.Data.Configurations;

internal sealed class InvestigationEntityConfiguration : IEntityTypeConfiguration<InvestigationEntity>
{
    public void Configure(EntityTypeBuilder<InvestigationEntity> b)
    {
        b.ToTable("entities", t => t.HasCheckConstraint("ck_entities_risk_range", "risk_score IS NULL OR (risk_score >= 0 AND risk_score <= 100)"));
        b.HasKey(x => x.Id);
        b.Property(x => x.DisplayName).HasMaxLength(300).IsRequired();
        b.Property(x => x.NormalizedValue).HasMaxLength(300).IsRequired();
        b.Property(x => x.AttributesJson).HasColumnType("jsonb");
        b.Property(x => x.RiskScore).HasPrecision(5, 2);

        // One node per real-world identifier per case: re-importing a statement must not duplicate the IBAN node.
        b.HasIndex(x => new { x.CaseId, x.Kind, x.NormalizedValue }).IsUnique();
        // Cross-case lookup ("which other cases contain this wallet?"), not unique by design.
        b.HasIndex(x => new { x.Kind, x.NormalizedValue });

        b.HasOne(x => x.Case).WithMany().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Sources).WithOne(x => x.Entity).HasForeignKey(x => x.EntityId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(x => x.Sources).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

internal sealed class EntitySourceConfiguration : IEntityTypeConfiguration<EntitySource>
{
    public void Configure(EntityTypeBuilder<EntitySource> b)
    {
        b.ToTable("entity_sources", t => t.HasCheckConstraint("ck_entity_sources_confidence", "confidence >= 0 AND confidence <= 1"));
        b.HasKey(x => new { x.EntityId, x.EvidenceItemId, x.Locator });
        b.Property(x => x.Locator).HasMaxLength(500);
        b.Property(x => x.Confidence).HasPrecision(4, 3);
        b.HasIndex(x => x.EvidenceItemId); // "what did we extract from evidence E?" (and impact analysis if E is challenged)
        b.HasOne(x => x.EvidenceItem).WithMany().HasForeignKey(x => x.EvidenceItemId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class RelationshipConfiguration : IEntityTypeConfiguration<Relationship>
{
    public void Configure(EntityTypeBuilder<Relationship> b)
    {
        b.ToTable("relationships", t =>
        {
            t.HasCheckConstraint("ck_relationships_amount_nonneg", "amount IS NULL OR amount >= 0");
            t.HasCheckConstraint("ck_relationships_confidence", "confidence >= 0 AND confidence <= 1");
        });
        b.HasKey(x => x.Id);
        b.Property(x => x.Amount).HasPrecision(38, 18);
        b.Property(x => x.Confidence).HasPrecision(4, 3);
        b.Property(x => x.Asset).HasMaxLength(20);
        b.Property(x => x.ExternalReference).HasMaxLength(200);
        b.Property(x => x.AttributesJson).HasColumnType("jsonb");

        // Graph traversal both directions, scoped to the case: "outflows of X", "inflows to Y".
        b.HasIndex(x => new { x.CaseId, x.SourceEntityId, x.OccurredAt });
        b.HasIndex(x => new { x.CaseId, x.TargetEntityId, x.OccurredAt });
        b.HasIndex(x => x.ExternalReference); // txid / bank ref lookup
        b.HasIndex(x => x.EvidenceItemId);

        b.HasOne(x => x.Case).WithMany().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.SourceEntity).WithMany().HasForeignKey(x => x.SourceEntityId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.TargetEntity).WithMany().HasForeignKey(x => x.TargetEntityId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.EvidenceItem).WithMany().HasForeignKey(x => x.EvidenceItemId).OnDelete(DeleteBehavior.Restrict);
    }
}
