import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ user: vi.fn(), access: vi.fn(), database: vi.fn() }));
vi.mock("@/lib/auth/session", async (original) => ({ ...(await original<object>()), requireUser: mocks.user }));
vi.mock("@/lib/auth/access", async (original) => ({ ...(await original<object>()), requireOrganizerAccess: mocks.access }));
vi.mock("@/lib/supabaseServer", () => ({ getSupabaseAdmin: mocks.database }));

import { GET } from "@/app/api/organizer/events/[eventId]/dashboard/route";
import { getOrganizerDashboard } from "@/controllers/organizerDashboardController";
import { AccessDeniedError } from "@/lib/auth/access";
import { cleanSearch, dashboardFiltersFrom } from "@/lib/organizerDashboard";

const row = (over: object) => ({
  runner_id: "r1", bib: "5001", name: "Demo Runner", distance: "5K", status: "finished",
  finish_time_ms: 1_900_000, net_time_ms: 1_800_000, overall_rank: 3, ...over,
});
const filters = { distance: null, status: null, search: "", page: 1 };

// A real Supabase client with a stand-in network, so the requests it builds can be checked.
let requests: { method: string; url: URL }[] = [];
let listed: object[] = [];
let pastTheEnd = false;
function database() {
  return createClient("http://database.test", "service-key", {
    global: {
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        const method = init?.method ?? "GET";
        requests.push({ method, url });
        const counted = (n: number) => new Response(null, { status: 200, headers: { "content-range": `*/${n}` } });
        if (method === "HEAD") return counted(url.pathname.endsWith("runner_access") ? 4 : 7);
        if (url.pathname.endsWith("runner_access")) return Response.json([{ runner_id: "r1" }]);
        if (pastTheEnd)
          return Response.json({ code: "PGRST103", message: "Requested range not satisfiable" }, { status: 416 });
        return Response.json(listed, { headers: { "content-range": `0-${listed.length - 1}/60` } });
      },
    },
  });
}
const listRequest = () =>
  requests.find((r) => r.method === "GET" && r.url.pathname.endsWith("official_race_results"))!.url;

beforeEach(() => {
  vi.clearAllMocks();
  requests = [];
  pastTheEnd = false;
  listed = [row({}), row({ runner_id: "r2", bib: "5002", status: "dnf" })];
  mocks.user.mockResolvedValue({ id: "organizer" });
  mocks.access.mockResolvedValue(undefined);
  mocks.database.mockImplementation(database);
});

describe("organizer dashboard data", () => {
  it("checks event access before reading anything", async () => {
    mocks.access.mockRejectedValue(new AccessDeniedError());
    await expect(getOrganizerDashboard("stranger", 1, filters)).rejects.toBeInstanceOf(AccessDeniedError);
    expect(requests).toEqual([]);
  });

  it("counts both distances and the claimed registrations of this event only", async () => {
    const data = await getOrganizerDashboard("organizer", 1, filters);
    expect(data.summary).toEqual([
      { distance: "5K", total: 7, finished: 7, dnf: 7, dns: 7 },
      { distance: "10K", total: 7, finished: 7, dnf: 7, dns: 7 },
    ]);
    expect(data.claimed).toBe(4);
    expect(data.matching).toBe(60);
    for (const { method, url } of requests.filter((r) => r.method === "HEAD")) {
      const key = url.pathname.endsWith("runner_access") ? "runners.event_id" : "event_id";
      expect([method, url.searchParams.get(key)]).toEqual(["HEAD", "eq.1"]);
    }
  });

  it("gives unfinished runners no time or rank and never asks for demo timing", async () => {
    const { runners } = await getOrganizerDashboard("organizer", 1, filters);
    expect(runners[0]).toMatchObject({ time_ms: 1_800_000, overall_rank: 3, linked: true });
    expect(runners[1]).toMatchObject({ status: "dnf", time_ms: null, overall_rank: null, linked: false });
    expect(listRequest().searchParams.get("select")).not.toContain("mock_");
  });

  it("pages and filters in the database", async () => {
    await getOrganizerDashboard("organizer", 1, { distance: "10K", status: "dnf", search: "O'Neil Jr.", page: 3 });
    const query = listRequest().searchParams;
    expect(query.get("event_id")).toBe("eq.1");
    expect(query.get("distance")).toBe("eq.10K");
    expect(query.get("status")).toBe("eq.dnf");
    expect(query.get("or")).toBe(`(bib.ilike."%O'Neil Jr.%",name.ilike."%O'Neil Jr.%")`);
    expect([query.get("offset"), query.get("limit")]).toEqual(["50", "25"]);
  });

  it("returns an empty page when the page number is past the last result", async () => {
    pastTheEnd = true;
    const data = await getOrganizerDashboard("organizer", 1, { ...filters, page: 99 });
    expect(data.runners).toEqual([]);
  });
});

describe("organizer dashboard filters", () => {
  it("strips characters that could change the database filter", () => {
    expect(cleanSearch(` a%_*,()"\\:b `)).toBe("ab");
  });

  it.each(["distance=21K", "status=finished,dnf", "page=0", "page=abc"])("rejects %s", (query) => {
    expect(dashboardFiltersFrom(new URLSearchParams(query))).toBeNull();
  });

  it("reads empty form values as no filter", () => {
    expect(dashboardFiltersFrom(new URLSearchParams("distance=&status=&search=&page=1"))).toEqual(filters);
  });
});

describe("organizer dashboard route", () => {
  const params = { params: Promise.resolve({ eventId: "1" }) };
  const get = (query = "") => GET(new Request(`http://localhost/api/organizer/events/1/dashboard${query}`), params);

  it("rejects an unsupported filter before any query", async () => {
    expect((await get("?distance=21K")).status).toBe(400);
    expect(requests).toEqual([]);
  });

  it("denies another event's organizer without returning runners", async () => {
    mocks.access.mockRejectedValue(new AccessDeniedError());
    const response = await get();
    expect(response.status).toBe(403);
    expect(await response.json()).not.toHaveProperty("runners");
  });

  it("answers privately", async () => {
    const response = await get();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
