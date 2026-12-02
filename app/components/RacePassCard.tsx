import Link from "next/link";
import { useId } from "react";
import type { CatalogRunner } from "@/lib/runnerCatalog";

export default function RacePassCard({ runner }: { runner: CatalogRunner }) {
  const detailsId = useId();
  return (
    <li className="registration-card race-pass-card">
      <div id={detailsId}>
        <p className="race-pass-event">{runner.event}</p>
        <h3>{runner.name}</h3>
        <p className="registration-meta">
          <span>{runner.category}</span>
          <span>{runner.bib_number ? `BIB ${runner.bib_number}` : "BIB unassigned"}</span>
        </p>
      </div>
      <div className="race-pass-actions">
        {runner.primaryAction === "view" ? (
          <Link
            className="button"
            href={`/wrapped/${encodeURIComponent(runner.id)}`}
            prefetch={false}
            aria-describedby={detailsId}
          >
            View Wrapped
          </Link>
        ) : (
          <p role="status" className="runner-workflow-status">
            {runner.primaryAction === "failed" ? "Wrapped is unavailable" : "Results not available yet"}
          </p>
        )}
        <Link className="race-pass-enrichment" href={`/runners/${encodeURIComponent(runner.id)}/photos`} prefetch={false} aria-describedby={detailsId}>
          Manage photos
        </Link>
      </div>
    </li>
  );
}
