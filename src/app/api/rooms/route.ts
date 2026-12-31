import { z } from "zod";
import { errorResponse, json, parseJson } from "@/lib/http";
import { GAME_IDS } from "@/lib/games";
import { requireViewer } from "@/lib/players";
import { createRoom } from "@/lib/rooms";

const createSchema = z.object({
  mode: z.enum(["PARTY", "SOLO"]),
  game: z.enum(GAME_IDS).optional(),
  name: z.string().trim().min(2).max(18).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await parseJson<unknown>(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        { error: { code: "BAD_REQUEST", message: "Tell us which kind of room to open." } },
        { status: 400 },
      );
    }
    const viewer = await requireViewer(request, parsed.data.name);
    const response = await createRoom({
      playerId: viewer.player.id,
      mode: parsed.data.mode,
      game: parsed.data.game,
      now: Date.now(),
    });
    return json(response, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
