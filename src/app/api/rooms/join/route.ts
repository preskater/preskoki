import { z } from "zod";
import { errorResponse, json, parseJson } from "@/lib/http";
import { requireViewer } from "@/lib/players";
import { joinRoom } from "@/lib/rooms";

const joinSchema = z.object({
  code: z.string().trim().min(4).max(8),
  name: z.string().trim().min(2).max(18).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await parseJson<unknown>(request);
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        { error: { code: "BAD_CODE", message: "That room code looks a little short." } },
        { status: 400 },
      );
    }
    const viewer = await requireViewer(request, parsed.data.name);
    const response = await joinRoom({
      code: parsed.data.code,
      playerId: viewer.player.id,
    });
    return json(response);
  } catch (error) {
    return errorResponse(error);
  }
}
