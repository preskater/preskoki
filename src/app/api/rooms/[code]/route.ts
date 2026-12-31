import { errorResponse, json } from "@/lib/http";
import { requireViewer } from "@/lib/players";
import { loadRoomResponse } from "@/lib/rooms";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const viewer = await requireViewer(request);
    const response = await loadRoomResponse(code.toUpperCase(), viewer.player.id);
    return json(response);
  } catch (error) {
    return errorResponse(error);
  }
}
