import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const modulePath = process.env.STRAVA_PGLITE_MODULE;

test("a sign-in finalizes only its own pending BIB sign-ups", { skip: !modulePath }, async () => {
  const { PGlite } = await import(pathToFileURL(resolve(modulePath!)).href);
  const db = new PGlite();
  try {
    await db.exec(`
      create schema auth;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
    `);
    for (const migration of (await readdir("supabase/migrations")).sort()) {
      if (migration.endsWith("_private_runner_photo_uploads.sql")) continue; // needs Storage
      // Superseded duplicate of 20261119193546; replaying both fails, and the hosted history has only the later one.
      if (migration === "20261114120000_runner_profiles_and_bib_linking.sql") continue;
      if (migration.endsWith("_mockup_bib_signup.sql")) {
        // That migration seeds a mock import run against event 1.
        await db.exec("insert into public.events(name,event_date) values ('Mockup event','2027-08-17')");
      }
      await db.exec(await readFile(`supabase/migrations/${migration}`, "utf8"));
    }
    await db.exec(await readFile("tests/sql/bib-signup-email.sql", "utf8"));
  } finally {
    await db.close();
  }
});
