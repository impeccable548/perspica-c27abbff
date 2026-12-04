import { describe, expect, it } from "vitest";
import { getCitationIssues, getGitHubRepositoryUrl, normalizeProjectUrl } from "@/lib/research-model";

describe("Perspica shared research model", () => {
  it("normalizes public project URLs and identifies GitHub repositories without a product-type fork", () => {
    const url = normalizeProjectUrl(" github.com/acme/engine/tree/main ");

    expect(url).toBe("https://github.com/acme/engine/tree/main");
    expect(getGitHubRepositoryUrl(url)).toBe("https://github.com/acme/engine");
    expect(getGitHubRepositoryUrl("https://acme.example")).toBeNull();
  });

  it("rejects unsafe or invalid project URLs before discovery", () => {
    expect(() => normalizeProjectUrl("javascript:alert(1)")).toThrow("Use an HTTP or HTTPS project URL.");
    expect(() => normalizeProjectUrl("http://localhost:8080")).toThrow("Enter a public website or repository URL.");
  });

  it("rejects every synthesis claim without a citation to collected evidence", () => {
    const claims = [
      { id: "claim-cited", statement: "The repository is public.", evidenceIds: ["evidence-1"] },
      { id: "claim-uncited", statement: "The project launched in 2024.", evidenceIds: [] },
      { id: "claim-unknown", statement: "The team has five members.", evidenceIds: ["not-collected"] },
    ];

    expect(getCitationIssues(claims, ["evidence-1"])).toEqual([
      { claimId: "claim-uncited", missingEvidenceIds: ["__missing_citation__"] },
      { claimId: "claim-unknown", missingEvidenceIds: ["not-collected"] },
    ]);
  });
});