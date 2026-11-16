export type DecodeInstruction = {
  index: number;
  program: string;
  action: string;
  description: string;
};

export type DecodeFlag = {
  severity: string;
  title: string;
  description: string;
};

export type DecodeData = {
  signature: string;
  network: string;
  status: string;
  slot: number;
  blockTime: string;
  fee: string;
  risk: { level: string; score: number; label: string };
  summary: string;
  instructions: DecodeInstruction[];
  flags: DecodeFlag[];
  balanceChanges: Array<{ asset: string; before: string; after: string; delta: string }>;
  participants: { signer: string; programs: string[] };
  source: string;
};

export type DecodeReply =
  | { success: true; data: DecodeData }
  | { success: false; error: { code: string; message: string } };

export function decodeTransactionInput(input: unknown): { status: number; body: DecodeReply } {
  const signature =
    typeof input === "object" && input !== null && "signature" in input && typeof input.signature === "string"
      ? input.signature.trim()
      : "";

  if (!signature) {
    return {
      status: 400,
      body: {
        success: false,
        error: { code: "MISSING_SIGNATURE", message: "A Solana transaction signature is required." },
      },
    };
  }

  if (signature.length < 32) {
    return {
      status: 422,
      body: {
        success: false,
        error: {
          code: "INVALID_SIGNATURE",
          message: "That signature looks too short. Paste the full transaction signature.",
        },
      },
    };
  }

  const isHighRisk = signature.toLowerCase().startsWith("bad");
  const data: DecodeData = {
    signature,
    network: "solana-mainnet",
    status: "confirmed",
    slot: 284971203,
    blockTime: "2024-11-18T14:32:08.000Z",
    fee: "0.000005 SOL",
    summary: isHighRisk
      ? "This transaction interacted with an unfamiliar program and attempted a high-value token approval."
      : "This transaction swapped SOL for USDC through Jupiter and returned the expected assets to your wallet.",
    risk: {
      level: isHighRisk ? "high" : "low",
      score: isHighRisk ? 78 : 8,
      label: isHighRisk ? "Review carefully" : "Looks standard",
    },
    instructions: [
      {
        index: 0,
        program: "Compute Budget",
        action: "Set priority fee",
        description: "Reserved a small amount of compute for the transaction to process quickly.",
      },
      {
        index: 1,
        program: isHighRisk ? "Unknown Program" : "Jupiter Aggregator",
        action: isHighRisk ? "Approve token delegate" : "Route token swap",
        description: isHighRisk
          ? "Requested authority to move tokens on your behalf. Confirm the spender before signing."
          : "Found the best available route across Solana liquidity pools.",
      },
      {
        index: 2,
        program: "SPL Token",
        action: isHighRisk ? "Transfer 4,280 USDC" : "Swap 0.42 SOL → 74.19 USDC",
        description: isHighRisk
          ? "Moved funds to an address not previously seen in this wallet."
          : "Exchanged assets and settled the output token in the connected wallet.",
      },
    ],
    balanceChanges: [
      { asset: "SOL", before: "12.8400", after: "12.4199", delta: "-0.4201" },
      { asset: "USDC", before: "1,204.62", after: "1,278.81", delta: "+74.19" },
    ],
    flags: isHighRisk
      ? [
          {
            severity: "high",
            title: "Unfamiliar token authority",
            description: "A program requested permission to move tokens. This is the main thing to verify.",
          },
          {
            severity: "medium",
            title: "New recipient address",
            description: "The destination has not appeared in the wallet's recent activity.",
          },
        ]
      : [
          {
            severity: "info",
            title: "No suspicious behavior detected",
            description: "The transaction follows a common swap pattern with expected account changes.",
          },
        ],
    participants: {
      signer: "7xKX...vN4q",
      programs: isHighRisk
        ? ["Compute Budget", "Unknown Program", "SPL Token"]
        : ["Compute Budget", "Jupiter Aggregator", "SPL Token"],
    },
    source: "Perspica mock decoder",
  };

  return { status: 200, body: { success: true, data } };
}