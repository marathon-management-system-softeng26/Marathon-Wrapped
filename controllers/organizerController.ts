import "server-only";
import { requireOrganizerAccess } from "@/lib/auth/access";
import { getSupabaseAdmin } from "@/lib/supabaseServer";
import { validateHeroDraft } from "@/lib/heroValidation";
import { requireRunnerAccess, AccessDeniedError } from "@/lib/auth/access";

export async function getHeroDraft(
  userId: string,
  eventId: number,
  runnerId: string,
) {
  await requireOrganizerAccess(userId, eventId);
  await requireRunnerAccess(userId, runnerId);
  const db = getSupabaseAdmin();
  const row = await db
    .from("runners")
    .select("name,bib_number,date_of_birth,gender,parental_consent,category_id")
    .eq("id", runnerId)
    .maybeSingle();
  if (row.error) throw new Error("Runner unavailable");
  if (!row.data) throw new AccessDeniedError();
  const category = await db
    .from("categories")
    .select("name,event_id")
    .eq("id", row.data.category_id)
    .single();
  if (category.error) throw new Error("Category unavailable");
  if (category.data.event_id !== eventId) throw new AccessDeniedError();
  const [chip, splits, metrics, photos] = await Promise.all([
    db
      .from("chip_results")
      .select("finisher,start_status,start_time,finish_time")
      .eq("runner_id", runnerId)
      .maybeSingle(),
    db
      .from("chip_splits")
      .select("km_marker,split_seconds")
      .eq("runner_id", runnerId)
      .order("km_marker"),
    db
      .from("strava_metrics")
      .select(
        "avg_heartrate,max_heartrate,elevation_gain_m,calories,avg_cadence,data_source",
      )
      .eq("runner_id", runnerId)
      .maybeSingle(),
    db
      .from("fotoyu_photos")
      .select("photo_url,photographer,captured_km,captured_at")
      .eq("runner_id", runnerId),
  ]);
  if (chip.error || splits.error || metrics.error || photos.error)
    throw new Error("Result unavailable");
  if (metrics.data && metrics.data.data_source !== "demo")
    throw new Error(
      "Live provider records cannot be edited through demo management.",
    );
  const { category_id, ...identity } = row.data;
  void category_id;
  return {
    ...identity,
    category: category.data.name,
    result: chip.data,
    enrichment: {
      metrics: metrics.data
        ? {
            avg_heartrate: metrics.data.avg_heartrate,
            max_heartrate: metrics.data.max_heartrate,
            elevation_gain_m:
              metrics.data.elevation_gain_m === null
                ? null
                : Number(metrics.data.elevation_gain_m),
            calories: metrics.data.calories,
            avg_cadence: metrics.data.avg_cadence,
          }
        : null,
      photos: photos.data,
    },
    splits: splits.data.map((split) => ({
      ...split,
      split_seconds: Number(split.split_seconds),
    })),
  };
}

export class OrganizerSaveError extends Error {
  status: number;
  constructor(code: string) {
    const conflict = code === "23505";
    super(
      conflict
        ? "That BIB is already assigned. Use a different BIB."
        : "The save was rejected. Check the BIB, the race-day minimum age for this category, parental consent under 17, the category, timing and splits.",
    );
    this.name = "OrganizerSaveError";
    this.status = conflict ? 409 : 422;
  }
}
export async function saveHeroRunner(
  userId: string,
  eventId: number,
  runnerId: string | null,
  input: unknown,
): Promise<{ runner_id: string }> {
  await requireOrganizerAccess(userId, eventId);
  const draft = validateHeroDraft(input, process.env.SUPABASE_URL);
  const { data, error } = await getSupabaseAdmin().rpc("save_hero_runner", {
    p_event_id: eventId,
    p_runner_id: runnerId,
    p_draft: draft,
  });
  if (error) {
    if (
      ["23505", "23514", "23503", "22023", "P0001", "P0002"].includes(
        error.code,
      )
    )
      throw new OrganizerSaveError(error.code);
    throw new Error("Runner management is unavailable.");
  }
  if (typeof data !== "string")
    throw new Error("Runner management returned an invalid response.");
  return { runner_id: data };
}

/**
 * Event results, plus the eligibility rule the `runners_eligibility` trigger enforces.
 *
 * The race date and each category's `min_age` travel with the results so the organizer form can
 * state and apply the same rule where a date of birth is actually typed. Neither value is private:
 * a race day and a category minimum are published entry requirements.
 */
export async function getEventResults(userId: string, eventId: number) {
  await requireOrganizerAccess(userId, eventId);
  const db = getSupabaseAdmin();
  const [eventRow, categories] = await Promise.all([
    db.from("events").select("name,event_date").eq("id", eventId).maybeSingle(),
    db.from("categories").select("id,name,distance_km,min_age").eq("event_id", eventId),
  ]);
  if (eventRow.error || categories.error)
    throw new Error("Event results are unavailable.");
  const event = eventRow.data
    ? { name: eventRow.data.name, event_date: eventRow.data.event_date }
    : null;
  const eligibility = categories.data.map((category) => ({
    name: category.name,
    min_age: category.min_age,
  }));
  const empty = { event, categories: eligibility, results: [] };
  if (!categories.data.length) return empty;
  const runners = await db
    .from("runners")
    .select("id,bib_number,name,category_id")
    // This roster manages demo registrations, not the imported ScoreNow catalog.
    .eq("source_kind", "legacy")
    .in(
      "category_id",
      categories.data.map((c) => c.id),
    )
    // Demonstration records only. Imported ScoreNow runners number in the thousands and
    // are paged by the organizer dashboard.
    .eq("source_kind", "legacy")
    .order("bib_number");
  if (runners.error) throw new Error("Event results are unavailable.");
  if (!runners.data.length) return empty;
  const results = await db
    .from("runner_wrapped")
    .select(
      "runner_id,start_status,finisher,elapsed_seconds,avg_pace_sec_km,category_rank,overall_rank",
    )
    .in(
      "runner_id",
      runners.data.map((r) => r.id),
    );
  if (results.error) throw new Error("Event results are unavailable.");
  // Whether a registration is claimed is operational status. The owning account's id and
  // email are never part of an organizer payload, so only a boolean leaves this function.
  const access = await db
    .from("runner_access")
    .select("runner_id")
    .in(
      "runner_id",
      runners.data.map((r) => r.id),
    );
  if (access.error) throw new Error("Event results are unavailable.");
  const linked = new Set((access.data ?? []).map((row) => row.runner_id));
  const rows = runners.data.map((runner) => {
    const category = categories.data.find((c) => c.id === runner.category_id)!;
    const result = results.data.find((r) => r.runner_id === runner.id);
    return {
      runner_id: runner.id,
      bib_number: runner.bib_number,
      name: runner.name,
      category: category.name,
      distance_km: Number(category.distance_km),
      status: !result
        ? "unavailable"
        : result.start_status === "dns"
          ? "dns"
          : result.finisher
            ? "finisher"
            : "dnf",
      elapsed_seconds: result?.elapsed_seconds ?? null,
      avg_pace_sec_km: result?.avg_pace_sec_km ?? null,
      category_rank: result?.category_rank ?? null,
      overall_rank: result?.overall_rank ?? null,
      linked: linked.has(runner.id),
    };
  });
  return { event, categories: eligibility, results: rows };
}
