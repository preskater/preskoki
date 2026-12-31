import { errorResponse, json } from "@/lib/http";
import { requireViewer, topUpPlayer } from "@/lib/players";

export async function POST(request: Request) {
  try {
    const viewer = await requireViewer(request);
    const player = await topUpPlayer(viewer.player.id);
    return json({
      me: { id: player.id, name: player.name, chips: player.chips },
      toppedUp: true,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
