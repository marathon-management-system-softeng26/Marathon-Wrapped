export const DASHBOARD_PAGE_SIZE = 25;

const DISTANCES = ["5K", "10K"] as const;
export const RESULT_STATUS_LABELS = {
  finished: "Finished",
  dnf: "Did not finish",
  dns: "Did not start",
  dq: "Disqualified",
  unknown: "Unknown",
} as const;

export type ResultStatus = keyof typeof RESULT_STATUS_LABELS;
export type DashboardFilters = {
  distance: (typeof DISTANCES)[number] | null;
  status: ResultStatus | null;
  search: string;
  page: number;
};
export type DistanceSummary = {
  distance: (typeof DISTANCES)[number];
  total: number;
  finished: number;
  dnf: number;
  dns: number;
};
export type DashboardRunner = {
  runner_id: string;
  bib_number: string;
  name: string;
  category: (typeof DISTANCES)[number];
  status: ResultStatus;
  time_ms: number | null;
  overall_rank: number | null;
  linked: boolean;
};
export type OrganizerDashboardData = {
  summary: DistanceSummary[];
  claimed: number;
  page: number;
  matching: number;
  runners: DashboardRunner[];
};

/** Keeps only characters that cannot change the meaning of a database filter. */
export function cleanSearch(value: string): string {
  return value.replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 60);
}

/** Null means the query string asked for something the dashboard does not offer. */
export function dashboardFiltersFrom(params: URLSearchParams): DashboardFilters | null {
  const distance = params.get("distance") || null;
  const status = params.get("status") || null;
  const page = params.get("page") ?? "1";
  if (distance && !DISTANCES.includes(distance as "5K")) return null;
  if (status && !Object.hasOwn(RESULT_STATUS_LABELS, status)) return null;
  if (!/^[1-9]\d{0,4}$/.test(page)) return null;
  return {
    distance: distance as DashboardFilters["distance"],
    status: status as DashboardFilters["status"],
    search: cleanSearch(params.get("search") ?? ""),
    page: Number(page),
  };
}
