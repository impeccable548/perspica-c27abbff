import { getGitHubRepositoryUrl, type DiscoveredSource } from "@/lib/research-model";

const GITHUB_API = "https://api.github.com";

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function uncheckedGitHub(detail: string): DiscoveredSource {
  return {
    kind: "github",
    url: null,
    title: "GitHub",
    status: "unchecked",
    detail,
    metadata: {},
    checkedAt: null,
    evidence: [],
  };
}

async function githubGet(path: string): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "Perspica-Project-Research",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
}

export async function inspectGitHub(repositoryUrl: string | null): Promise<DiscoveredSource> {
  if (!repositoryUrl) {
    return uncheckedGitHub("No public GitHub repository was found on the inspected website.");
  }

  const canonicalRepository = getGitHubRepositoryUrl(repositoryUrl);
  if (!canonicalRepository) {
    return uncheckedGitHub("The provided GitHub URL did not identify a public repository.");
  }

  const parsedUrl = new URL(canonicalRepository);
  const [owner, repository] = parsedUrl.pathname.split("/").filter(Boolean);
  if (!owner || !repository) {
    return uncheckedGitHub("The provided GitHub URL did not identify a public repository.");
  }

  try {
    const repositoryResponse = await githubGet(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`);
    if (!repositoryResponse.ok) {
      const errorBody = await repositoryResponse.text();
      console.error(`[GitHub] Repository lookup failed [${repositoryResponse.status}]: ${errorBody}`);
      return {
        ...uncheckedGitHub("The public repository could not be checked."),
        url: canonicalRepository,
        status: "unavailable",
        checkedAt: new Date().toISOString(),
      };
    }

    const repo = asRecord((await repositoryResponse.json()) as unknown);
    if (!repo) {
      return {
        ...uncheckedGitHub("GitHub returned an unreadable repository record."),
        url: canonicalRepository,
        status: "unavailable",
        checkedAt: new Date().toISOString(),
      };
    }

    const fullName = stringValue(repo["full_name"]) ?? `${owner}/${repository}`;
    const description = stringValue(repo["description"]);
    const createdAt = stringValue(repo["created_at"]);
    const updatedAt = stringValue(repo["updated_at"]);
    const language = stringValue(repo["language"]);
    const stars = numberValue(repo["stargazers_count"]);
    const forks = numberValue(repo["forks_count"]);
    const evidence = [{
      externalKey: "github:repository",
      evidenceKind: "repository",
      title: fullName,
      excerpt: [
        description ? `Description: ${description}` : null,
        language ? `Primary language: ${language}` : null,
        stars !== null ? `Public stars: ${stars}` : null,
        forks !== null ? `Public forks: ${forks}` : null,
        createdAt ? `Repository created: ${createdAt}` : null,
        updatedAt ? `Repository last updated: ${updatedAt}` : null,
      ].filter((line): line is string => line !== null).join("\n"),
      sourceUrl: canonicalRepository,
      publishedAt: createdAt,
    }];

    let detail = "Public repository details collected.";
    try {
      const commitsResponse = await githubGet(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/commits?per_page=10`);
      if (!commitsResponse.ok) {
        const errorBody = await commitsResponse.text();
        console.error(`[GitHub] Commit history lookup failed [${commitsResponse.status}]: ${errorBody}`);
        detail = "Repository details were collected; public commit history was unavailable.";
      } else {
        const commits = (await commitsResponse.json()) as unknown;
        if (Array.isArray(commits)) {
          for (const item of commits) {
            const commitRecord = asRecord(item);
            const commit = asRecord(commitRecord?.["commit"]);
            const author = asRecord(commit?.["author"]);
            const committer = asRecord(commit?.["committer"]);
            const sha = stringValue(commitRecord?.["sha"]);
            const message = stringValue(commit?.["message"]);
            if (!sha || !message) continue;
            const publishedAt = stringValue(author?.["date"]) ?? stringValue(committer?.["date"]);
            const commitUrl = stringValue(commitRecord?.["html_url"]) ?? canonicalRepository;
            evidence.push({
              externalKey: `github:commit:${sha}`,
              evidenceKind: "commit",
              title: message.split("\n")[0] ?? "Repository commit",
              excerpt: message.slice(0, 1400),
              sourceUrl: commitUrl,
              publishedAt,
            });
          }
        }
      }
    } catch (error) {
      console.error("[GitHub] Commit history lookup failed", error);
      detail = "Repository details were collected; public commit history was unavailable.";
    }

    return {
      kind: "github",
      url: canonicalRepository,
      title: fullName,
      status: "available",
      detail,
      metadata: {
        fullName,
        description,
        language,
        stars,
        forks,
        createdAt,
        updatedAt,
      },
      checkedAt: new Date().toISOString(),
      evidence,
    };
  } catch (error) {
    console.error("[GitHub] Repository lookup failed", error);
    return {
      ...uncheckedGitHub("The public repository could not be checked."),
      url: canonicalRepository,
      status: "unavailable",
      checkedAt: new Date().toISOString(),
    };
  }
}