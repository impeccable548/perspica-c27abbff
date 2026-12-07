export type SourceKind = "website" | "github" | "other";
export type SourceStatus = "available" | "unavailable" | "unchecked";

export type DiscoveredEvidence = {
  externalKey: string;
  evidenceKind: string;
  title: string;
  excerpt: string;
  sourceUrl: string;
  publishedAt: string | null;
};

export type DiscoveredSource = {
  kind: SourceKind;
  url: string | null;
  title: string;
  status: SourceStatus;
  detail: string | null;
  metadata: Record<string, string | number | boolean | null>;
  checkedAt: string | null;
  evidence: DiscoveredEvidence[];
};

export type ProjectSource = {
  id: string;
  projectId: string;
  kind: SourceKind;
  url: string | null;
  title: string;
  checkedAt: string | null;
  status: SourceStatus;
  detail: string | null;
};

export type EvidenceItem = {
  id: string;
  sourceId: string;
  sourceUrl: string;
  evidenceKind: string;
  title: string;
  excerpt: string;
  observedAt: string;
  publishedAt: string | null;
};

export type TimelineEvent = {
  id: string;
  occurredAt: string;
  evidenceIds: string[];
  label: string;
};

export type SynthesisClaim = {
  id: string;
  statement: string;
  evidenceIds: string[];
};

export type IntelligenceReport = {
  summary: string;
  summaryEvidenceIds: string[];
  claims: SynthesisClaim[];
  unknowns: string[];
  createdAt: string;
};

export type ResearchProjectSummary = {
  id: string;
  canonicalUrl: string;
  name: string;
  summary: string | null;
  updatedAt: string;
  sourceCount: number;
  evidenceCount: number;
  latestReportAt: string | null;
};

export type ResearchProjectWorkspace = {
  project: {
    id: string;
    canonicalUrl: string;
    name: string;
    summary: string | null;
    createdAt: string;
    updatedAt: string;
  };
  sources: ProjectSource[];
  evidence: EvidenceItem[];
  report: IntelligenceReport | null;
};

export type CitationIssue = {
  claimId: string;
  missingEvidenceIds: string[];
};

export function getCitationIssues(
  claims: SynthesisClaim[],
  collectedEvidenceIds: Iterable<string>,
): CitationIssue[] {
  const knownEvidence = new Set(collectedEvidenceIds);

  return claims.flatMap((claim) => {
    const missingEvidenceIds = claim.evidenceIds.filter((id) => !knownEvidence.has(id));
    if (claim.evidenceIds.length === 0) missingEvidenceIds.push("__missing_citation__");
    return missingEvidenceIds.length > 0 ? [{ claimId: claim.id, missingEvidenceIds }] : [];
  });
}

export function getReportCitationIssues(
  report: Pick<IntelligenceReport, "summary" | "summaryEvidenceIds" | "claims">,
  collectedEvidenceIds: Iterable<string>,
): CitationIssue[] {
  return getCitationIssues(
    [
      { id: "report-summary", statement: report.summary, evidenceIds: report.summaryEvidenceIds },
      ...report.claims,
    ],
    collectedEvidenceIds,
  );
}

export function normalizeProjectUrl(rawUrl: string): string {
  const value = rawUrl.trim();
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("Enter a valid website or repository URL.");
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Use an HTTP or HTTPS project URL.");
  }
  if (!url.hostname || url.username || url.password) {
    throw new Error("Enter a public URL without sign-in details.");
  }
  if (url.hostname === "localhost" || url.hostname.endsWith(".local")) {
    throw new Error("Enter a public website or repository URL.");
  }

  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

export function getGitHubRepositoryUrl(projectUrl: string): string | null {
  const url = new URL(projectUrl);
  if (url.hostname.toLowerCase() !== "github.com") return null;

  const [owner, repository] = url.pathname.split("/").filter(Boolean);
  if (!owner || !repository) return null;

  return `https://github.com/${owner}/${repository.replace(/\.git$/i, "")}`;
}