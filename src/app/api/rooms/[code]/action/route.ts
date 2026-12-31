import { z } from "zod";
import { errorResponse, json, parseJson } from "@/lib/http";
import { requireViewer } from "@/lib/players";
import { loadRoomResponse, performRoundAction } from "@/lib/rooms";

const actionSchema = z.object({
  type: z.enum(["bet", "spin", "deal", "hit", "stand", "double", "reveal"]),
  amount: z.number().int().min(10).max(500).optional(),
  option: z.string().max(16).optional(),
  side: z.enum(["A", "B"]).optional(),
  actionId: z.string().max(80).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const viewer = await requireViewer(request);
    const body = await parseJson<unknown>(request);
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        { error: { code: "BAD_ACTION", message: "That table action did not make sense." } },
        { status: 400 },
      );
    }
    await performRoundAction({
      code: code.toUpperCase(),
      playerId: viewer.player.id,
      action: parsed.data,
      now: Date.now(),
    });
    const response = await loadRoomResponse(code.toUpperCase(), viewer.player.id);
    return json(response);
  } catch (error) {
    return errorResponse(error);
  }
}
