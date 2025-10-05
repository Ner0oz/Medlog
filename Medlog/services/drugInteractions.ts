// services/drugInteractions.ts
import { api } from "./api";

export type SeverityKey = "low" | "moderate" | "high";
export type DrugInteraction = {
  drug1: string;
  drug2: string;
  severity: SeverityKey;
  description?: string;
};

type ApiResultRow = {
  a: string;
  b: string;
  severity?: string;   // "low" | "moderate" | "high" | "unknown"
  summary?: string;
  found?: boolean;
};
type ApiResponse = {
  results?: ApiResultRow[];
  notFound?: string[];
};

const norm = (s: string) => s.trim().toLowerCase();
const normalizeSeverity = (s?: string): SeverityKey | null => {
  const v = (s || "").toLowerCase().trim();
  if (v === "low") return "low";
  if (v === "moderate" || v === "medium") return "moderate";
  if (v === "high" || v === "major" || v === "severe" || v === "serious") return "high";
  return null; // unknown/invalid
};

export async function fetchDrugInteractions(names: string[]): Promise<DrugInteraction[]> {
  const clean = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
  if (clean.length < 2) return [];

  const url = `/interactions/check`;
  const payload = { names: clean };

  try {
    const resp = await api.post<ApiResponse>(
      url,
      payload,
      { timeout: 15000, headers: { "Content-Type": "application/json" } }
    );

    const data = resp.data ?? {};
    const rows = Array.isArray(data.results) ? data.results : [];

    // 🔎 Debug: see what we actually got back
    console.log("[DI] request:", payload);
    console.log("[DI] response rows:", rows);

    if (rows.length === 0) return [];

    // Keep any row with a real (non-unknown) severity.
    const filtered = rows.filter((r) => normalizeSeverity(r.severity) !== null);

    // Map to UI model
    const mapped: DrugInteraction[] = filtered.map((r) => ({
      drug1: String(r.a),
      drug2: String(r.b),
      severity: normalizeSeverity(r.severity)!,
      description: r.summary ?? "",
    }));

    // De-dup (case-insensitive, order-insensitive)
    const seen = new Set<string>();
    const out: DrugInteraction[] = [];
    for (const it of mapped) {
      const k = [norm(it.drug1), norm(it.drug2)].sort().join("::");
      if (!seen.has(k)) { seen.add(k); out.push(it); }
    }
    return out;
  } catch (err: any) {
    console.log("DrugInteractions POST failed:", {
      url: (api.defaults.baseURL || "") + url,
      payload,
      msg: err?.message,
      code: err?.code,
      status: err?.response?.status,
      data: err?.response?.data,
    });
    throw err;
  }
}

export const severityUi: Record<"low" | "moderate" | "high", { label: string; color: string }> = {
  low:      { label: "منخفض",  color: "#22C55E" },
  moderate: { label: "متوسط",  color: "#F59E0B" },
  high:     { label: "مرتفع",  color: "#EF4444" },
};


