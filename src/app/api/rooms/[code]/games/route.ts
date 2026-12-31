import { z } from "zod";
import { errorResponse, json, parseJson } from "@/lib/http";
import { GAME_IDS } from "@/lib/games";
import { requireViewer } from "@/lib/players";
import { startRoomGame } from "@/lib/rooms";

const gameSchema = z.object({ game: z.enum(GAME_IDS) });

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const viewer = await requireViewer(request);
    const body = await parseJson<unknown>(request);
    const parsed = gameSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        { error: { code: "BAD_GAME", message: "Pick a game from the list." } },
        { status: 400 },
      );
    }
    const response = await startRoomGame({
      code: code.toUpperCase(),
      playerId: viewer.player.id,
      game: parsed.data.game,
      now: Date.now(),
    });
    return json(response);
  } catch (error) {
    return errorResponse(error);
  }
}
