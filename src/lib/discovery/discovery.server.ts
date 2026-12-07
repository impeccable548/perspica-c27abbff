import { getGitHubRepositoryUrl, type DiscoveredSource } from "@/lib/research-model";
import { inspectGitHub } from "./github.server";
import { inspectWebsite, websiteNotProvided } from "./website.server";

function websiteWithoutRepositoryLink(): DiscoveredSource {
  return {
    kind: "github",
    url: null,
    title: "GitHub",
    status: "unchecked",
    detail: "No public GitHub repository was found on the inspected website.",
    metadata: {},
    checkedAt: null,
    evidence: [],
  };
}

export async function discoverProject(canonicalUrl: string) {
  const directRepository = getGitHubRepositoryUrl(canonicalUrl);
  const website = directRepository ? websiteNotProvided() : await inspectWebsite(canonicalUrl);
  const linkedRepository = typeof website.metadata["githubRepository"] === "string"
    ? website.metadata["githubRepository"]
    : null;
  const github = await inspectGitHub(directRepository ?? linkedRepository);
  const sources = directRepository && github.status === "unchecked"
    ? [{ ...github, ...websiteWithoutRepositoryLink(), url: null }]
    : [website, github];

  const websiteDescription = website.metadata["description"];
  const githubDescription = github.metadata["description"];
  const summary = typeof websiteDescription === "string"
    ? websiteDescription
    : typeof githubDescription === "string"
      ? githubDescription
      : null;
  const name = website.status === "available" && website.title !== "Website"
    ? website.title
    : typeof github.metadata["fullName"] === "string"
      ? github.metadata["fullName"]
      : new URL(canonicalUrl).hostname;

  return { name, summary, sources };
}

export function normalizeDiscoveredRepository(url: string): string | null {
  return getGitHubRepositoryUrl(url);
}