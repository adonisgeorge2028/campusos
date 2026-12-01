// ---------------------------------------------------------------------------
// Contact and report storage
//
// Reports are intentionally not part of a user's workspace. They are private
// submissions for the deployment owner. With a Supabase service key they go to
// the `reports` table; otherwise they are appended to .data/reports.json.
// ---------------------------------------------------------------------------

import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { serviceClient } from "@/lib/server/supabase-service";
import type { ReportInput } from "@/lib/validation";

const FILE_PATH = path.join(process.cwd(), ".data", "reports.json");
const MAX_LOCAL_REPORTS = 500;

export interface StoredReport extends ReportInput {
  id: string;
  userAgent: string;
  createdAt: string;
}

async function readLocalReports(): Promise<StoredReport[]> {
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredReport[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalReports(reports: StoredReport[]): Promise<void> {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(reports, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
}

export async function saveReport(
  input: ReportInput,
  userAgent: string | null,
): Promise<StoredReport> {
  const report: StoredReport = {
    ...input,
    id: randomUUID(),
    userAgent: (userAgent ?? "").slice(0, 300),
    createdAt: new Date().toISOString(),
  };

  const supabase = serviceClient();
  if (supabase) {
    const { error } = await supabase.from("reports").insert({
      id: report.id,
      kind: report.kind,
      name: report.name,
      email: report.email,
      message: report.message,
      page: report.page,
      user_agent: report.userAgent,
      created_at: report.createdAt,
    });
    if (error) {
      throw new Error(`Could not save report to Supabase: ${error.message}`);
    }
    return report;
  }

  const existing = await readLocalReports();
  await writeLocalReports([report, ...existing].slice(0, MAX_LOCAL_REPORTS));
  return report;
}

export async function listReports(limit = 100): Promise<StoredReport[]> {
  const supabase = serviceClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(`Could not read reports: ${error.message}`);
    return (data ?? []).map((row) => ({
      id: String(row.id),
      kind: row.kind,
      name: row.name ?? "",
      email: row.email ?? "",
      message: row.message ?? "",
      page: row.page ?? "",
      userAgent: row.user_agent ?? "",
      createdAt: row.created_at,
    }));
  }
  return (await readLocalReports()).slice(0, limit);
}
