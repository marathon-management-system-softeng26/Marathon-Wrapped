// Puts the resized persona pictures on the demo runners' Wrapped, labeled as demonstration photos.
// Preview:  node --env-file=.env.local --experimental-strip-types scripts/seed-demo-persona-photos.mts
// Apply:    the same command with --apply
// Replaces the shared stock photo for these two runners only. Safe to run twice.
// After this runs, the older seed-demo-photos.mts no longer finds its three stock mappings.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const url = process.env.SUPABASE_URL, ref = process.env.SUPABASE_DEMO_PROJECT_REF;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !ref || !key || new URL(url).hostname !== `${ref}.supabase.co`) throw new Error("Dedicated demo project opt-in required.");
const apply = process.argv.includes("--apply");
const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const label = "Demo picture (illustrative)";
const stockLabel = "Martin Vorel (CC0; demo stock)";
// Fixed ids keep reruns idempotent and set the gallery order (the app sorts by id).
const sets = [
  { bib: "HERO-5K-001", persona: "aina", count: 4, prefix: "a1" },
  { bib: "HERO-10K-001", persona: "budi", count: 5, prefix: "b1" },
] as const;

const runners = await client.from("runners").select("id,bib_number").eq("source_kind", "legacy")
  .in("bib_number", sets.map((set) => set.bib));
if (runners.error || runners.data.length !== sets.length) throw new Error("Seed the demo runners before adding their photos.");

for (const set of sets) {
  const runnerId = runners.data.find((runner) => runner.bib_number === set.bib)!.id;
  const rows = [];
  for (let index = 1; index <= set.count; index++) {
    const file = `${set.persona}-${index}.jpg`;
    const bytes = readFileSync(`scripts/demo-photos/${file}`);
    const path = `demo-runners/${file}`;
    if (apply) {
      const uploaded = await client.storage.from("race-photos").upload(path, bytes, { contentType: "image/jpeg", upsert: true });
      if (uploaded.error) throw new Error(`Upload failed for ${file}.`);
    }
    rows.push({
      id: `${set.prefix}000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
      bib_number: set.bib, runner_id: runnerId, photographer: label,
      photo_url: client.storage.from("race-photos").getPublicUrl(path).data.publicUrl,
    });
  }
  if (!apply) {
    console.log(`Would add ${rows.length} pictures to ${set.bib} and remove its stock photo.`);
    continue;
  }
  // Add first, remove second: a failure never leaves the runner with an empty gallery.
  const saved = await client.from("fotoyu_photos").upsert(rows, { onConflict: "id" });
  if (saved.error) throw new Error(`Could not save photos for ${set.bib}.`);
  const removed = await client.from("fotoyu_photos").delete().eq("runner_id", runnerId).eq("photographer", stockLabel);
  if (removed.error) throw new Error(`Pictures were added, but the stock photo for ${set.bib} remains.`);
  console.log(`Added ${rows.length} pictures to ${set.bib}.`);
}
if (!apply) console.log("Preview only. Nothing was changed. Add --apply to write.");
