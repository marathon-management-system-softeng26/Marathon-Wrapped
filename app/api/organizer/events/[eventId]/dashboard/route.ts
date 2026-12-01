import { requireUser } from "@/lib/auth/session";
import { getOrganizerDashboard } from "@/controllers/organizerDashboardController";
import { dashboardFiltersFrom } from "@/lib/organizerDashboard";
import { eventIdFrom, organizerError, organizerFailure, privateHeaders } from "@/lib/organizerHttp";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const eventId = eventIdFrom((await params).eventId);
  if (!eventId) return organizerError("Invalid event identifier.", 400);
  const filters = dashboardFiltersFrom(new URL(request.url).searchParams);
  if (!filters) return organizerError("Invalid dashboard filter.", 400);
  try {
    const user = await requireUser();
    return Response.json(await getOrganizerDashboard(user.id, eventId, filters), { headers: privateHeaders });
  } catch (cause) { return organizerFailure(cause); }
}
