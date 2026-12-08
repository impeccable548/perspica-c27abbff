import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json, Tables } from "@/integrations/supabase/types";
import {
  normalizeProjectUrl,
  type EvidenceItem,
  type IntelligenceReport,
  type ProjectSource,
  type ResearchProjectSummary,
  type ResearchProjectWorkspace,
  type SourceKind,
  type SourceStatus,
  type SynthesisClaim,
} from "@/lib/research-model";
import { discoverProject } from "@/lib/discovery/discovery.server";
import { generateCitedReport } from "@/lib/report.server";

type ResearchClient = SupabaseClient<Database>;

function isJsonRecord(value: Json): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseClaims(value: Json): SynthesisClaim[] {
  if (!Array.isArray(value)) return [];

  const claims: SynthesisClaim[] = [];
  for (const item of value) {
    if (!isJsonRecord(item)) continue;
    const id = item["id"];
    const statement = item["statement"];
    const evidenceIds = item["evidenceIds"];
    if (
      typeof id === "string" &&
      typeof statement === "string" &&
      Array.isArray(evidenceIds) &&
      evidenceIds.every((evidenceId) => typeof evidenceId === "string")
    ) {
      claims.push({ id, statement, evidenceIds });
    }
  }
  return claims;
}

function parseUnknowns(value: Json): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function sourceKind(value: string): SourceKind {
  return value === "website" || value === "github" || value === "other" ? value : "other";
}

function sourceStatus(value: string): SourceStatus {
  return value === "available" || value === "unavailable" || value === "unchecked" ? value : "unchecked";
}

function mapSource(row: Tables<"project_sources">): ProjectSource {
  return {
    id: row.id,
    projectId: row.project_id,
    kind: sourceKind(row.kind),
    url: row.url,
    title: row.title,
    checkedAt: row.checked_at,
    status: sourceStatus(row.status),
    detail: row.detail,
  };
}

function mapEvidence(row: Tables<"project_evidence">): EvidenceItem {
  return {
    id: row.id,
    sourceId: row.source_id,
    sourceUrl: row.source_url,
    evidenceKind: row.evidence_kind,
    title: row.title,
    excerpt: row.excerpt,
    observedAt: row.observed_at,
    publishedAt: row.published_at,
  };
}

function mapReport(row: Tables<"research_reports"> | null): IntelligenceReport | null {
  if (!row) return null;
  return {
    summary: row.summary,
    summaryEvidenceIds: row.summary_evidence_ids,
    claims: parseClaims(row.claims),
    unknowns: parseUnknowns(row.unknowns),
    createdAt: row.created_at,
  };
}

async function loadProjectWorkspace(
  supabase: ResearchClient,
  projectId: string,
  userId: string,
): Promise<ResearchProjectWorkspace> {
  const { data: project, error: projectError } = await supabase
    .from("research_projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();

  if (projectError || !project) throw new Error("This project is unavailable or no longer in your workspace.");

  const [sourcesResult, evidenceResult, reportResult] = await Promise.all([
    supabase.from("project_sources").select("*").eq("project_id", projectId).eq("user_id", userId),
    supabase.from("project_evidence").select("*").eq("project_id", projectId).eq("user_id", userId)
      .order("published_at", { ascending: true, nullsFirst: false })
      .order("observed_at", { ascending: true }),
    supabase.from("research_reports").select("*").eq("project_id", projectId).eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  if (sourcesResult.error || evidenceResult.error || reportResult.error) {
    console.error("[Perspica] Unable to load project records", {
      sources: sourcesResult.error?.message,
      evidence: evidenceResult.error?.message,
      reports: reportResult.error?.message,
    });
    throw new Error("This project's research could not be loaded. Please try again.");
  }

  return {
    project: {
      id: project.id,
      canonicalUrl: project.canonical_url,
      name: project.name,
      summary: project.summary,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
    },
    sources: (sourcesResult.data ?? []).map(mapSource),
    evidence: (evidenceResult.data ?? []).map(mapEvidence),
    report: mapReport(reportResult.data),
  };
}

export const getResearchProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ResearchProjectSummary[]> => {
    const { data: projects, error: projectsError } = await context.supabase
      .from("research_projects")
      .select("*")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false });
    if (projectsError) throw new Error("Your saved research could not be loaded. Please try again.");
    if (!projects || projects.length === 0) return [];

    const [sourcesResult, evidenceResult, reportsResult] = await Promise.all([
      context.supabase.from("project_sources").select("project_id").eq("user_id", context.userId),
      context.supabase.from("project_evidence").select("project_id").eq("user_id", context.userId),
      context.supabase.from("research_reports").select("project_id, created_at").eq("user_id", context.userId)
        .order("created_at", { ascending: false }),
    ]);
    if (sourcesResult.error || evidenceResult.error || reportsResult.error) {
      throw new Error("Your saved research could not be loaded. Please try again.");
    }

    const sourceCounts = new Map<string, number>();
    const evidenceCounts = new Map<string, number>();
    const latestReports = new Map<string, string>();
    for (const row of sourcesResult.data ?? []) sourceCounts.set(row.project_id, (sourceCounts.get(row.project_id) ?? 0) + 1);
    for (const row of evidenceResult.data ?? []) evidenceCounts.set(row.project_id, (evidenceCounts.get(row.project_id) ?? 0) + 1);
    for (const row of reportsResult.data ?? []) {
      if (!latestReports.has(row.project_id)) latestReports.set(row.project_id, row.created_at);
    }

    return projects.map((project) => ({
      id: project.id,
      canonicalUrl: project.canonical_url,
      name: project.name,
      summary: project.summary,
      updatedAt: project.updated_at,
      sourceCount: sourceCounts.get(project.id) ?? 0,
      evidenceCount: evidenceCounts.get(project.id) ?? 0,
      latestReportAt: latestReports.get(project.id) ?? null,
    }));
  });

export const getResearchProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ projectId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => loadProjectWorkspace(context.supabase, data.projectId, context.userId));

export const runProjectDiscovery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ url: z.string().trim().min(1).max(2048) }).parse(input))
  .handler(async ({ data, context }) => {
    const canonicalUrl = normalizeProjectUrl(data.url);
    const fallbackName = new URL(canonicalUrl).hostname;
    const { data: project, error: projectError } = await context.supabase
      .from("research_projects")
      .upsert({
        user_id: context.userId,
        canonical_url: canonicalUrl,
        name: fallbackName,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,canonical_url" })
      .select("*")
      .single();
    if (projectError || !project) {
      console.error("[Perspica] Unable to save project", projectError?.message);
      throw new Error("The project could not be saved. Please try again.");
    }

    const discovery = await discoverProject(canonicalUrl);
    const { data: updatedProject, error: updateError } = await context.supabase
      .from("research_projects")
      .update({
        name: discovery.name || fallbackName,
        summary: discovery.summary ?? project.summary,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id)
      .eq("user_id", context.userId)
      .select("*")
      .single();
    if (updateError || !updatedProject) {
      console.error("[Perspica] Unable to update project", updateError?.message);
      throw new Error("The project was saved, but its latest source details could not be updated.");
    }

    for (const source of discovery.sources) {
      const { data: savedSource, error: sourceError } = await context.supabase
        .from("project_sources")
        .upsert({
          project_id: project.id,
          user_id: context.userId,
          kind: source.kind,
          url: source.url,
          title: source.title,
          status: source.status,
          detail: source.detail,
          metadata: source.metadata,
          checked_at: source.checkedAt,
          updated_at: new Date().toISOString(),
        }, { onConflict: "project_id,kind" })
        .select("id")
        .single();
      if (sourceError || !savedSource) {
        console.error("[Perspica] Unable to save project source", sourceError?.message);
        throw new Error("The project was saved, but source details could not be stored.");
      }

      const evidenceRows = source.evidence.map((item) => ({
        project_id: project.id,
        source_id: savedSource.id,
        user_id: context.userId,
        external_key: item.externalKey,
        evidence_kind: item.evidenceKind,
        title: item.title,
        excerpt: item.excerpt,
        source_url: item.sourceUrl,
        observed_at: new Date().toISOString(),
        published_at: item.publishedAt,
      }));
      if (evidenceRows.length > 0) {
        const { error: evidenceError } = await context.supabase
          .from("project_evidence")
          .upsert(evidenceRows, { onConflict: "source_id,external_key" });
        if (evidenceError) {
          console.error("[Perspica] Unable to save collected evidence", evidenceError.message);
          throw new Error("The project was saved, but some collected evidence could not be stored.");
        }
      }
    }

    return loadProjectWorkspace(context.supabase, project.id, context.userId);
  });

export const createProjectReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ projectId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const workspace = await loadProjectWorkspace(context.supabase, data.projectId, context.userId);
    if (workspace.evidence.length === 0) {
      throw new Error("Collect evidence from a public source before generating a report.");
    }

    const report: IntelligenceReport = await generateCitedReport(workspace.evidence);
    const { error: reportError } = await context.supabase.from("research_reports").insert({
      project_id: data.projectId,
      user_id: context.userId,
      summary: report.summary,
      summary_evidence_ids: report.summaryEvidenceIds,
      claims: report.claims,
      unknowns: report.unknowns,
    });
    if (reportError) {
      console.error("[Perspica] Unable to save report", reportError.message);
      throw new Error("The report was created but could not be saved. Your collected evidence is still available.");
    }

    return loadProjectWorkspace(context.supabase, data.projectId, context.userId);
  });