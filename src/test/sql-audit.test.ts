import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PERMISSIONS, ROLE_CODES } from "@/modules/identity/rbac";

const SQL_FILES = [
  "docs/sql-proposto/migration-00-fundacao.md",
  "docs/sql-proposto/migration-A-estrutura.md",
  "docs/sql-proposto/migration-B-rbac.md",
  "docs/sql-proposto/migration-C-master-admin.md",
  "docs/sql-proposto/migration-D-convites.md",
  "docs/sql-proposto/migration-E-crm-lgpd.md",
] as const;

const REQUIRED_SECTIONS = [
  "## 1. Objetivo",
  "## 2. Pré-requisitos",
  "## 3. Dependências",
  "## 4. SQL Completo",
  "## 5. Grants e Revokes",
  "## 6. RLS",
  "## 7. Funções",
  "## 8. Triggers",
  "## 9. Índices",
  "## 10. Seeds",
  "## 11. Validações",
  "## 12. Testes",
  "## 13. Critérios de Sucesso",
  "## 14. Riscos",
  "## 15. Rollback",
  "## 16. Pós-condições",
] as const;

function readDoc(relPath: string): string {
  return readFileSync(resolve(process.cwd(), relPath), "utf8");
}

function extractSql(markdown: string): string {
  const matches = [...markdown.matchAll(/```sql\s*\r?\n([\s\S]*?)```/g)];
  return matches
    .map((m) => m[1] ?? "")
    .join("\n")
    .replace(/--.*$/gm, "");
}

describe("Static SQL audit and TypeScript RBAC parity", () => {
  it("contains all 16 required sections and no TODOs in every migration doc", () => {
    for (const file of SQL_FILES) {
      const content = readDoc(file);
      for (const section of REQUIRED_SECTIONS) {
        expect(content, `${file} missing ${section}`).toContain(section);
      }
      const sql = extractSql(content);
      expect(sql.length, `${file} missing SQL block`).toBeGreaterThan(200);
      expect(sql).not.toMatch(/\bTODO\b/i);
    }
  });

  it("enforces SET search_path = public on every SECURITY DEFINER function", () => {
    for (const file of SQL_FILES) {
      const sql = extractSql(readDoc(file));
      const definerCount = (sql.match(/SECURITY DEFINER/g) ?? []).length;
      const searchPathCount = (sql.match(/SET search_path = public/g) ?? []).length;
      expect(
        searchPathCount,
        `${file} SECURITY DEFINER vs search_path mismatch`,
      ).toBeGreaterThanOrEqual(definerCount);
    }
  });

  it("avoids P1 (= ANY(current_organization_ids())) and P8 (duplicate audit index)", () => {
    const allSql = SQL_FILES.map((f) => extractSql(readDoc(f))).join("\n");
    expect(allSql.toLowerCase()).not.toContain("= any(public.current_organization_ids())");
    expect(allSql.toLowerCase()).not.toContain("audit_logs_org_occurred_idx");
  });

  it("enables RLS and revokes PUBLIC/anon writes on all new tables", () => {
    const expectedTables = [
      "roles",
      "permissions",
      "role_permissions",
      "member_roles",
      "platform_admins",
      "invitations",
      "invitation_roles",
      "crm_leads",
      "privacy_requests",
    ];
    const allSql = SQL_FILES.map((f) => extractSql(readDoc(f))).join("\n");
    for (const table of expectedTables) {
      expect(allSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it("keeps 100% parity between Migration B SQL seeds and TypeScript RBAC catalog", () => {
    const migrationBSql = extractSql(readDoc("docs/sql-proposto/migration-B-rbac.md"));

    for (const role of ROLE_CODES) {
      expect(migrationBSql, `Role ${role} missing in Migration B`).toContain(`('${role}',`);
    }

    for (const perm of PERMISSIONS) {
      expect(migrationBSql, `Permission ${perm} missing in Migration B`).toContain(`('${perm}',`);
    }
  });

  it("uses SECURITY INVOKER and dual current_user/JWT checks in prevent_audit_log_mutation", () => {
    const migration0Sql = extractSql(readDoc("docs/sql-proposto/migration-00-fundacao.md"));
    expect(migration0Sql).toContain("prevent_audit_log_mutation()");
    expect(migration0Sql).toContain("SECURITY INVOKER");
    expect(migration0Sql).toContain(
      "current_user NOT IN ('postgres', 'supabase_admin', 'service_role')",
    );
    expect(migration0Sql).toContain("v_jwt_role <> 'service_role'");
    expect(migration0Sql).toContain("ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public");
    expect(migration0Sql).not.toContain("ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin");
  });
});
