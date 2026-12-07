import { getGitHubRepositoryUrl, type DiscoveredSource } from "@/lib/research-model";

const FIRECRAWL_GATEWAY = "https://connector-gateway.lovable.dev/firecrawl/v2";

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function uncheckedWebsite(detail: string): DiscoveredSource {
  return {
    kind: "website",
    url: null,
    title: "Website",
    status: "unchecked",
    detail,
    metadata: {},
    checkedAt: null,
    evidence: [],
  };
}

export async function inspectWebsite(url: string): Promise<DiscoveredSource> {
  const lovableApiKey = process.env["LOVABLE_API_KEY"];
  const firecrawlApiKey = process.env["FIRECRAWL_API_KEY"];
  if (!lovableApiKey || !firecrawlApiKey) {
    return {
      ...uncheckedWebsite("Website inspection is unavailable right now."),
      url,
      status: "unavailable",
    };
  }

  try {
    const response = await fetch(`${FIRECRAWL_GATEWAY}/scrape`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "X-Connection-Api-Key": firecrawlApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["markdown", "links"],
        onlyMainContent: true,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[Firecrawl] Website inspection failed [${response.status}]: ${errorBody}`);
      return {
        ...uncheckedWebsite("The website could not be inspected."),
        url,
        status: "unavailable",
        checkedAt: new Date().toISOString(),
      };
    }

    const payload = asRecord((await response.json()) as unknown);
    const data = asRecord(payload?.["data"]);
    const metadata = asRecord(data?.["metadata"]);
    if (!data || payload?.["success"] === false) {
      return {
        ...uncheckedWebsite("The website did not return readable public content."),
        url,
        status: "unavailable",
        checkedAt: new Date().toISOString(),
      };
    }

    const pageTitle = stringValue(metadata?.["title"]);
    const description = stringValue(metadata?.["description"]);
    const markdown = stringValue(data["markdown"]);
    const title = pageTitle ?? new URL(url).hostname;
    const excerpt = [description, markdown].filter((part): part is string => part !== null).join("\n\n").slice(0, 3200);
    const links = Array.isArray(data["links"])
      ? data["links"].filter((link): link is string => typeof link === "string")
      : [];

    let githubRepository: string | null = null;
    for (const link of links) {
      try {
        githubRepository = getGitHubRepositoryUrl(link);
        if (githubRepository) break;
      } catch {
        continue;
      }
    }

    const evidence = excerpt
      ? [{
          externalKey: "website:landing-page",
          evidenceKind: "website",
          title,
          excerpt,
          sourceUrl: url,
          publishedAt: null,
        }]
      : [];

    return {
      kind: "website",
      url,
      title,
      status: evidence.length > 0 ? "available" : "unavailable",
      detail: evidence.length > 0 ? "Public page content collected." : "The website returned no readable page content.",
      metadata: {
        description,
        githubRepository,
      },
      checkedAt: new Date().toISOString(),
      evidence,
    };
  } catch (error) {
    console.error("[Firecrawl] Website inspection failed", error);
    return {
      ...uncheckedWebsite("The website could not be inspected."),
      url,
      status: "unavailable",
      checkedAt: new Date().toISOString(),
    };
  }
}

export function websiteNotProvided(): DiscoveredSource {
  return uncheckedWebsite("No website URL was provided for this project.");
}