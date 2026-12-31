import { GameError } from "@/lib/games/types";

export function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, {
    ...init,
    headers: {
      "Cache-Control": "no-store",
      ...(init?.headers ?? {}),
    },
  });
}

export function errorResponse(error: unknown): Response {
  if (error instanceof Error && error.name === "GameError" && "code" in error) {
    const gameError = error as Error & { code: string };
    const status =
      gameError.code === "NO_SESSION"
        ? 401
        : gameError.code === "HOST_ONLY" || gameError.code === "NOT_IN_ROOM"
          ? 403
          : gameError.code === "NO_ROOM" || gameError.code === "NO_PLAYER"
            ? 404
            : gameError.code === "CONFLICT" || gameError.code === "ROUND_ACTIVE"
              ? 409
              : 400;
    return json(
      { error: { code: gameError.code, message: gameError.message } },
      { status },
    );
  }
  console.error(error);
  return json(
    {
      error: {
        code: "SERVER_ERROR",
        message: "Something went sideways at the table. Try again.",
      },
    },
    { status: 500 },
  );
}

export async function parseJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new GameError("BAD_JSON", "That request was not valid JSON.");
  }
}
