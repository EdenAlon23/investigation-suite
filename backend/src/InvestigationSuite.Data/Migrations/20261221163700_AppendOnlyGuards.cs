using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace InvestigationSuite.Data.Migrations
{
    /// <summary>
    /// Database-level enforcement that audit_entries and custody_events are append-only.
    /// WHY in the DB and not only in C#: a bug, a rogue script, or a compromised API process
    /// still cannot UPDATE/DELETE history. In production also REVOKE UPDATE, DELETE, TRUNCATE
    /// from the application role (done below; roles come from infra/db/init/01-roles.sh). Two fences.
    /// </summary>
    public partial class AppendOnlyGuards : Migration
    {
        private static readonly string[] Tables = ["audit_entries", "custody_events"];

        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE OR REPLACE FUNCTION forbid_mutation() RETURNS trigger
                LANGUAGE plpgsql AS $$
                BEGIN
                    RAISE EXCEPTION 'Table % is append-only (% blocked)', TG_TABLE_NAME, TG_OP
                        USING ERRCODE = 'insufficient_privilege';
                END;
                $$;
                """);

            foreach (var table in Tables)
            {
                migrationBuilder.Sql($"""
                    CREATE TRIGGER trg_{table}_no_update_delete
                        BEFORE UPDATE OR DELETE ON {table}
                        FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
                    CREATE TRIGGER trg_{table}_no_truncate
                        BEFORE TRUNCATE ON {table}
                        FOR EACH STATEMENT EXECUTE FUNCTION forbid_mutation();
                    """);
            }

            // Prevention layer 1: the API's DB role simply lacks the privilege (no-op if the role doesn't exist, e.g. in tests).
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'suite_app') THEN
                        REVOKE UPDATE, DELETE, TRUNCATE ON audit_entries, custody_events FROM suite_app;
                    END IF;
                END
                $$;
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var table in Tables)
            {
                migrationBuilder.Sql($"""
                    DROP TRIGGER IF EXISTS trg_{table}_no_update_delete ON {table};
                    DROP TRIGGER IF EXISTS trg_{table}_no_truncate ON {table};
                    """);
            }

            migrationBuilder.Sql("DROP FUNCTION IF EXISTS forbid_mutation();");
        }
    }
}
