import { z } from "zod";
import { errorResponse, json, parseJson } from "@/lib/http";
import { getViewer, requireViewer } from "@/lib/players";
import { ledgerForPlayer } from "@/lib/rooms";

const nameSchema = z.string().trim().min(2).max(18).optional();

export async function GET(request: Request) {
  try {
    const viewer = await getViewer(request);
    if (!viewer) return json({ me: null });
    const ledger = await ledgerForPlayer(viewer.player.id);
    return json({
      me: { id: viewer.player.id, name: viewer.player.name, chips: viewer.player.chips },
      ledger: ledger.map((entry) => ({
        id: entry.id,
        amount: entry.amount,
        kind: entry.kind,
        note: entry.note,
        createdAt: entry.createdAt,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await parseJson<unknown>(request);
    const parsed = z.object({ name: nameSchema }).safeParse(body);
    if (!parsed.success) {
      return json({ error: { code: "BAD_NAME", message: "Pick a name between 2 and 18 characters." } }, { status: 400 });
    }
    const viewer = await requireViewer(request, parsed.data.name);
    return json({
      me: { id: viewer.player.id, name: viewer.player.name, chips: viewer.player.chips },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
