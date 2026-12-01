import "server-only";
import { requireOrganizerAccess } from "@/lib/auth/access";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import {
  DASHBOARD_PAGE_SIZE,
  type DashboardFilters,
  type DistanceSummary,
  type OrganizerDashboardData,
} from "@/lib/organizerDashboard";

const unavailable = () => new Error("The organizer dashboard is unavailable.");

/**
 * Read-only overview of an event's published results, plus one page of runners.
 *
 * An event holds thousands of results, so totals are counted in the database and rows are
 * paged there. Times and ranks are returned for finishers only: the demo timing stored for
 * unfinished results is never selected.
 */
export async function getOrganizerDashboard(
  userId: string,
  eventId: number,
  filters: DashboardFilters,
): Promise<OrganizerDashboardData> {
  await requireOrganizerAccess(userId, eventId);
  const db = getSupabaseAdmin();

  async function count(distance: "5K" | "10K", status?: "finished" | "dnf" | "dns") {
    let query = db
      .from("official_race_results")
      .select("runner_id", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("distance", distance);
    if (status) query = query.eq("status", status);
    const response = await query;
    if (response.error || response.count === null) throw unavailable();
    return response.count;
  }
  async function summarize(distance: "5K" | "10K"): Promise<DistanceSummary> {
    const [total, finished, dnf, dns] = await Promise.all([
      count(distance),
      count(distance, "finished"),
      count(distance, "dnf"),
      count(distance, "dns"),
    ]);
    return { distance, total, finished, dnf, dns };
  }

  const from = (filters.page - 1) * DASHBOARD_PAGE_SIZE;
  let list = db
    .from("official_race_results")
    .select(
      "runner_id,bib,name,distance,status,finish_time_ms,net_time_ms,overall_rank",
      { count: "exact" },
    )
    .eq("event_id", eventId);
  if (filters.distance) list = list.eq("distance", filters.distance);
  if (filters.status) list = list.eq("status", filters.status);
  // `search` is already reduced to letters, digits, spaces, hyphens, apostrophes and periods.
  if (filters.search)
    list = list.or(`bib.ilike."%${filters.search}%",name.ilike."%${filters.search}%"`);

  const [summary, claimed, page] = await Promise.all([
    Promise.all([summarize("5K"), summarize("10K")]),
    db
      .from("runner_access")
      .select("runner_id,runners!inner(event_id)", { count: "exact", head: true })
      .eq("runners.event_id", eventId),
    list
      .order("distance", { ascending: false })
      .order("overall_rank", { ascending: true, nullsFirst: false })
      .order("bib", { ascending: true })
      .range(from, from + DASHBOARD_PAGE_SIZE - 1),
  ]);
  // PGRST103: the requested page starts past the last row.
  const pastTheEnd = page.error?.code === "PGRST103";
  if (claimed.error || claimed.count === null || (page.error && !pastTheEnd))
    throw unavailable();
  const results = pastTheEnd ? [] : (page.data ?? []);

  let linked = new Set<string>();
  if (results.length) {
    const access = await db
      .from("runner_access")
      .select("runner_id")
      .in("runner_id", results.map((row) => row.runner_id));
    if (access.error) throw unavailable();
    linked = new Set((access.data ?? []).map((row) => row.runner_id));
  }

  return {
    summary,
    claimed: claimed.count,
    page: filters.page,
    matching: page.count ?? 0,
    runners: results.map((row) => {
      const finished = row.status === "finished";
      return {
        runner_id: row.runner_id,
        bib_number: row.bib,
        name: row.name,
        category: row.distance,
        status: row.status,
        time_ms: finished ? (row.net_time_ms ?? row.finish_time_ms) : null,
        overall_rank: finished ? row.overall_rank : null,
        linked: linked.has(row.runner_id),
      };
    }),
  };
}
