import { createFileRoute } from "@tanstack/react-router";
import { decodeTransactionInput } from "@/lib/decode";

export const Route = createFileRoute("/api/decode")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const input: unknown = await request.json();
          const { status, body } = decodeTransactionInput(input);
          return Response.json(body, { status });
        } catch {
          return Response.json(
            {
              success: false,
              error: { code: "INVALID_REQUEST", message: "The request body must be valid JSON." },
            },
            { status: 400 },
          );
        }
      },
    },
  },
});