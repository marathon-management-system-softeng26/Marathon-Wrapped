"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  DASHBOARD_PAGE_SIZE,
  RESULT_STATUS_LABELS,
  type DashboardRunner,
  type OrganizerDashboardData,
} from "@/lib/organizerDashboard";
import { formatMmSs } from "@/lib/format";
import OrganizerRunnerAccess from "./OrganizerRunnerAccess";
import RunnerFeedback from "./RunnerFeedback";

const count = (value: number) => value.toLocaleString("en-GB");

/** Published results for one event: totals, a searchable runner list and claim codes. */
export default function OrganizerDashboard({ eventId }: { eventId: string }) {
  const [filters, setFilters] = useState({ distance: "", status: "", search: "", page: 1 }),
    [typed, setTyped] = useState(""),
    [version, setVersion] = useState(0),
    [data, setData] = useState<OrganizerDashboardData | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [claiming, setClaiming] = useState<DashboardRunner | null>(null);
  const claimPanel = useRef<HTMLDivElement>(null);

  // The panel sits above the table, so bring it into view when a row opens it.
  useEffect(() => {
    if (claiming) claimPanel.current?.scrollIntoView({ block: "nearest" });
  }, [claiming]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ ...filters, page: String(filters.page) });
    fetch(`/api/organizer/events/${eventId}/dashboard?${query}`, {
      cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace("/login");
          return;
        }
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setData(body);
        setError("");
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(cause.message || "The dashboard could not load.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [eventId, filters, version]);

  function apply(change: Partial<typeof filters>) {
    setLoading(true);
    setClaiming(null);
    setFilters((current) => ({ ...current, page: 1, ...change }));
  }
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply({ search: typed });
  }
  const pages = data ? Math.max(1, Math.ceil(data.matching / DASHBOARD_PAGE_SIZE)) : 1;

  return (
    <section className="organizer-dashboard" aria-labelledby="organizer-dashboard-heading">
      <h2 id="organizer-dashboard-heading">Event dashboard</h2>
      {error && (
        <RunnerFeedback kind="error" title={error}>
          <button onClick={() => { setLoading(true); setVersion((v) => v + 1); }}>
            Retry dashboard
          </button>
        </RunnerFeedback>
      )}
      {data && (
        <dl className="organizer-stats">
          {data.summary.map((item) => (
            <div key={item.distance}>
              <dt>{item.distance} results</dt>
              <dd>{count(item.total)}</dd>
              <dd className="organizer-stat-detail">
                {count(item.finished)} finished · {count(item.dnf)} did not finish ·{" "}
                {count(item.dns)} did not start
              </dd>
            </div>
          ))}
          <div>
            <dt>Claimed registrations</dt>
            <dd>{count(data.claimed)}</dd>
            <dd className="organizer-stat-detail">Linked to a runner account</dd>
          </div>
        </dl>
      )}
      <form className="organizer-filters" onSubmit={search} role="search">
        <label>
          Name or BIB
          <input type="search" maxLength={60} value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        <label>
          Distance
          <select value={filters.distance} onChange={(e) => apply({ distance: e.target.value, search: typed })}>
            <option value="">All distances</option>
            <option value="5K">5K</option>
            <option value="10K">10K</option>
          </select>
        </label>
        <label>
          Status
          <select value={filters.status} onChange={(e) => apply({ status: e.target.value, search: typed })}>
            <option value="">All statuses</option>
            {Object.entries(RESULT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <button type="submit">Search</button>
      </form>
      {claiming && (
        <div className="organizer-claim" ref={claimPanel}>
          <OrganizerRunnerAccess key={claiming.runner_id} eventId={eventId} rows={[claiming]} />
        </div>
      )}
      {loading ? (
        <RunnerFeedback kind="status" title="Loading published results…" />
      ) : (
        data && !error && (
          <>
            <div className="table-scroll" tabIndex={0}>
              <table>
                <caption>Published results · {count(data.matching)} runners</caption>
                <thead>
                  <tr>
                    <th>Runner / BIB</th>
                    <th>Distance</th>
                    <th>Status</th>
                    <th>Time</th>
                    <th>Overall rank</th>
                    <th>Account</th>
                  </tr>
                </thead>
                <tbody>
                  {data.runners.map((runner) => (
                    <tr key={runner.runner_id}>
                      <td>
                        <b>{runner.name || "Name not published"}</b>
                        <small>{runner.bib_number}</small>
                      </td>
                      <td>{runner.category}</td>
                      <td>{RESULT_STATUS_LABELS[runner.status]}</td>
                      <td>{runner.time_ms === null ? "—" : formatMmSs(runner.time_ms / 1000)}</td>
                      <td>{runner.overall_rank ?? "—"}</td>
                      <td>
                        {runner.linked ? (
                          "Claimed"
                        ) : (
                          <button
                            type="button"
                            className="quiet"
                            aria-label={`Claim code for BIB ${runner.bib_number}`}
                            onClick={() => setClaiming(runner)}
                          >
                            Claim code
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data.runners.length && <p>No runners match these filters.</p>}
            </div>
            <nav className="organizer-pages" aria-label="Result pages">
              <button type="button" disabled={filters.page <= 1} onClick={() => apply({ page: filters.page - 1 })}>
                Previous
              </button>
              <span>Page {count(filters.page)} of {count(pages)}</span>
              <button type="button" disabled={filters.page >= pages} onClick={() => apply({ page: filters.page + 1 })}>
                Next
              </button>
            </nav>
          </>
        )
      )}
    </section>
  );
}
