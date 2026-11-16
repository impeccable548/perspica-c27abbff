import { describe, expect, it } from "vitest";
import { decodeTransactionInput } from "@/lib/decode";

const standardSignature = "5K2M6w9cVq8nY3rT1aP7sH4jL6uE2xB9mQ8kD3fG5zR1";

describe("Perspica mock transaction decoder", () => {
  it("returns the standard transaction preview for a full signature", () => {
    const result = decodeTransactionInput({ signature: standardSignature });

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      success: true,
      data: {
        signature: standardSignature,
        network: "solana-mainnet",
        risk: { level: "low", score: 8, label: "Looks standard" },
        source: "Perspica mock decoder",
      },
    });
  });

  it("returns the higher-risk preview for signatures beginning with bad", () => {
    const result = decodeTransactionInput({ signature: "bad123456789012345678901234567890123456" });

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      success: true,
      data: { risk: { level: "high", score: 78, label: "Review carefully" } },
    });
  });

  it("returns HTTP 400 when a signature is missing or blank", () => {
    const missing = decodeTransactionInput({});
    const blank = decodeTransactionInput({ signature: "   " });

    expect(missing.status).toBe(400);
    expect(missing.body).toMatchObject({ success: false, error: { code: "MISSING_SIGNATURE" } });
    expect(blank.status).toBe(400);
  });

  it("returns HTTP 422 for signatures shorter than 32 characters", () => {
    const result = decodeTransactionInput({ signature: "abc" });

    expect(result.status).toBe(422);
    expect(result.body).toMatchObject({ success: false, error: { code: "INVALID_SIGNATURE" } });
  });
});