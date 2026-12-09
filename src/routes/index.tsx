import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileText,
  Github,
  Globe2,
  Layers3,
  LogOut,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthState } from "@/components/auth-provider";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import {
  createProjectReport,
  getResearchProject,
  getResearchProjects,
  runProjectDiscovery,
} from "@/lib/research.functions";
import {
  normalizeProjectUrl,
  type EvidenceItem,
  type ProjectSource,
  type ResearchProjectSummary,
  type ResearchProjectWorkspace,
  type SourceStatus,
  type SynthesisClaim,
} from "@/lib/research-model";

const navigation = [
  { label: "Overview", icon: Layers3 },
  { label: "Projects", icon: Search },
  { label: "Sources", icon: Globe2 },
  { label: "Timeline", icon: Clock3 },
  { label: "Reports", icon: FileText },
] as const;

type WorkspaceView = (typeof navigation)[number]["label"];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Perspica — Project Intelligence Workspace" },
      {
        name: "description",
        content: "Research public project signals with traceable evidence and source-backed intelligence.",
      },
      { property: "og:title", content: "Perspica — Project Intelligence Workspace" },
      {
        property: "og:description",
        content: "Research public project signals with traceable evidence and source-backed intelligence.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});

function Workspace() {
  const [activeView, setActiveView] = useState<WorkspaceView>("Overview");
  const [projectUrl, setProjectUrl] = useState("");
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
  const [projects, setProjects] = useState<ResearchProjectSummary[]>([]);
  const [selectedProject, setSelectedProject] = useState<ResearchProjectWorkspace | null>(null);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isLoadingProject, setIsLoadingProject] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const { user, loading: isAuthLoading } = useAuthState();
  const queryClient = useQueryClient();
  const listProjects = useServerFn(getResearchProjects);
  const loadProject = useServerFn(getResearchProject);
  const discoverProject = useServerFn(runProjectDiscovery);
  const generateReport = useServerFn(createProjectReport);

  const refreshProjects = useCallback(async () => {
    if (!user) return;
    const savedProjects = await listProjects();
    setProjects(savedProjects);
  }, [listProjects, user]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setProjects([]);
      setSelectedProject(null);
      setIsLoadingProjects(false);
      return () => { active = false; };
    }

    setIsLoadingProjects(true);
    void listProjects().then((savedProjects) => {
      if (active) setProjects(savedProjects);
    }).catch((error: unknown) => {
      if (active) setNotice({ message: error instanceof Error ? error.message : "Saved projects could not be loaded.", error: true });
    }).finally(() => {
      if (active) setIsLoadingProjects(false);
    });
    return () => { active = false; };
  }, [listProjects, user]);

  const signIn = async (provider: "google" | "lovable") => {
    setAuthMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) setAuthMessage(result.error.message || "Sign-in could not be started.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Sign-in could not be started.");
    }
  };

  const signOut = async () => {
    setAuthMessage("");
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) setAuthMessage("Sign-out could not be completed. Please try again.");
  };

  const startResearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    if (!user) {
      setNotice({ message: "Sign in to save and research a project.", error: true });
      return;
    }

    try {
      const normalizedUrl = normalizeProjectUrl(projectUrl);
      setProjectUrl(normalizedUrl);
      setIsResearching(true);
      const workspace = await discoverProject({ data: { url: normalizedUrl } });
      setSelectedProject(workspace);
      setActiveView("Overview");
      setNotice({ message: "Project research is saved. Review the sources and collected evidence below.", error: false });
      await refreshProjects();
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : "The project could not be researched.", error: true });
    } finally {
      setIsResearching(false);
    }
  };

  const openProject = async (projectId: string) => {
    setNotice(null);
    setIsLoadingProject(true);
    try {
      const workspace = await loadProject({ data: { projectId } });
      setSelectedProject(workspace);
      setProjectUrl(workspace.project.canonicalUrl);
      setActiveView("Overview");
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : "This project could not be opened.", error: true });
    } finally {
      setIsLoadingProject(false);
    }
  };

  const buildReport = async () => {
    if (!selectedProject) return;
    setNotice(null);
    setIsGeneratingReport(true);
    try {
      const workspace = await generateReport({ data: { projectId: selectedProject.project.id } });
      setSelectedProject(workspace);
      setActiveView("Reports");
      setNotice({ message: "Your cited intelligence report is saved.", error: false });
      await refreshProjects();
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : "The report could not be generated.", error: true });
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const sourceById = new Map((selectedProject?.sources ?? []).map((source) => [source.id, source]));

  return (
    <div className="perspica-workspace">
      <aside className="workspace-sidebar">
        <a className="workspace-brand" href="#workspace" aria-label="Perspica workspace">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>perspica</span>
        </a>

        <div className="sidebar-caption">RESEARCH</div>
        <nav className="workspace-navigation" aria-label="Workspace navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              className={`workspace-nav-item${activeView === label ? " is-active" : ""}`}
              onClick={() => setActiveView(label)}
              aria-current={activeView === label ? "page" : undefined}
            >
              <Icon size={16} strokeWidth={1.7} />
              <span>{label}</span>
              {label === "Projects" && <span className="nav-count">0</span>}
            </Button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-footer">
          <div className="account-avatar" aria-hidden="true">{user?.email?.slice(0, 1).toUpperCase() ?? "P"}</div>
          <div className="account-copy">
            <span>{user?.email ?? (isAuthLoading ? "Checking account" : "Personal workspace")}</span>
            <small>{user ? "Signed in" : "Sign in to save research"}</small>
          </div>
          <CircleHelp size={16} aria-hidden="true" />
        </div>
      </aside>

      <main className="workspace-main" id="workspace">
        <header className="workspace-topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{activeView}</strong></div>
          <div className="topbar-actions">
            <div className="topbar-state"><span className="state-dot" />{user ? "Research desk" : "Public sources"}</div>
            {user ? (
              <>
                <span className="account-email" title={user.email ?? "Signed in"}>{user.email ?? "Signed in"}</span>
                <Button type="button" size="icon" variant="ghost" onClick={signOut} aria-label="Sign out" title="Sign out">
                  <LogOut size={16} />
                </Button>
              </>
            ) : (
              <div className="workspace-signin-actions">
                <Button type="button" size="sm" variant="outline" disabled={isAuthLoading} onClick={() => void signIn("google")}>Google</Button>
                <Button type="button" size="sm" disabled={isAuthLoading} onClick={() => void signIn("lovable")}>Sign in</Button>
              </div>
            )}
          </div>
        </header>

        <div className="workspace-content">
          <section className="page-heading">
            <div className="eyebrow"><span className="eyebrow-dot" />PROJECT INTELLIGENCE</div>
            <h1>{activeView === "Overview" ? "Research a project." : activeView}</h1>
            <p>{activeView === "Overview" ? "A public record, built from sources you can inspect." : selectedProject?.project.name ?? "Select a saved project to continue."}</p>
          </section>

          {authMessage && <p className="intake-notice" role="status" data-error="true">{authMessage}</p>}
          {notice && <p className="intake-notice" role="status" data-error={String(notice.error)}>{notice.message}</p>}

          {activeView === "Overview" && (
            <>
              <section className="intake-panel" aria-labelledby="intake-title">
                <div className="intake-heading">
                  <div>
                    <div className="section-index">01 <span>·</span> PROJECT INTAKE</div>
                    <h2 id="intake-title">Where should we look?</h2>
                  </div>
                  <span className="intake-type"><Globe2 size={14} /> PUBLIC SIGNALS</span>
                </div>

                <form className="intake-form" onSubmit={(event) => void startResearch(event)}>
                  <label className="input-label" htmlFor="project-url">PROJECT URL</label>
                  <div className="intake-input-row">
                    <div className="url-input-wrap">
                      <Search size={18} aria-hidden="true" />
                      <Input
                        id="project-url"
                        type="text"
                        inputMode="url"
                        autoComplete="url"
                        maxLength={2048}
                        placeholder="Website or GitHub repository"
                        value={projectUrl}
                        onChange={(event) => {
                          setProjectUrl(event.target.value);
                          setNotice(null);
                        }}
                        aria-describedby="project-url-help"
                      />
                    </div>
                    <Button type="submit" className="research-button" disabled={isResearching || isAuthLoading}>
                      {isResearching ? "Collecting evidence…" : "Start research"} <ArrowRight size={16} />
                    </Button>
                  </div>
                  <div className="form-footnote" id="project-url-help">
                    <span><Globe2 size={13} /> Website</span>
                    <span className="footnote-divider" />
                    <span><Github size={13} /> GitHub</span>
                    <span className="footnote-spacer" />
                    <span className="read-only-note"><Activity size={13} /> Public sources only</span>
                  </div>
                </form>
              </section>

              <section className="workspace-lower" aria-label="Research workspace">
                <div className="projects-section">
                  <div className="section-header">
                    <div>
                      <div className="section-index">02 <span>·</span> YOUR RESEARCH</div>
                      <h2>Recent projects</h2>
                    </div>
                    <span className="item-count">{projects.length} PROJECT{projects.length === 1 ? "" : "S"}</span>
                  </div>
                  {isLoadingProjects || isLoadingProject ? (
                    <div className="empty-projects" role="status">Loading saved research…</div>
                  ) : projects.length > 0 ? (
                    <div className="project-list">
                      {projects.slice(0, 5).map((project) => (
                        <ProjectRow key={project.id} project={project} onOpen={() => void openProject(project.id)} />
                      ))}
                    </div>
                  ) : (
                    <div className="empty-projects">
                      <div className="empty-icon"><Layers3 size={20} strokeWidth={1.5} /></div>
                      <h3>{user ? "No projects yet" : "Your research workspace"}</h3>
                      <p>{user ? "Saved projects will appear here." : "Sign in to save project research."}</p>
                    </div>
                  )}
                </div>

                <aside className="signals-panel" aria-label="Source coverage">
                  <div className="section-index">03 <span>·</span> SOURCE COVERAGE</div>
                  <h2>{selectedProject?.project.name ?? "Signals, not silos."}</h2>
                  <p>{selectedProject ? selectedProject.project.summary ?? selectedProject.project.canonicalUrl : "One project. Whatever public sources it actually has."}</p>
                  <SourceCoverage sources={selectedProject?.sources ?? []} />
                </aside>
              </section>

              {selectedProject && (
                <ProjectOverview workspace={selectedProject} sourceById={sourceById} onBuildReport={() => void buildReport()} isGeneratingReport={isGeneratingReport} />
              )}

              <section className="method-strip" aria-label="Research stages">
                <div className="method-title"><Sparkles size={15} /><span>RESEARCH PATH</span></div>
                <div className="method-steps">
                  <span className="method-step is-current">Discovery</span><ArrowRight size={13} />
                  <span className="method-step">Sources</span><ArrowRight size={13} />
                  <span className="method-step">Evidence</span><ArrowRight size={13} />
                  <span className="method-step">Analysis</span><ArrowRight size={13} />
                  <span className="method-step">Report</span>
                </div>
              </section>
            </>
          )}

          {activeView === "Projects" && (
            <ProjectsView projects={projects} isLoading={isLoadingProjects || isLoadingProject} onOpen={(id) => void openProject(id)} />
          )}

          {activeView !== "Overview" && activeView !== "Projects" && (
            selectedProject ? (
              <ResearchView
                view={activeView}
                workspace={selectedProject}
                sourceById={sourceById}
                onBuildReport={() => void buildReport()}
                isGeneratingReport={isGeneratingReport}
              />
            ) : (
              <div className="empty-view-panel">
                <span className="empty-icon"><BookOpenText size={20} strokeWidth={1.5} /></span>
                <h2>No project selected</h2>
                <p>Choose a saved project to inspect its sources, evidence, and report.</p>
                <Button type="button" variant="outline" onClick={() => setActiveView("Projects")}>
                  Browse projects <ChevronRight size={15} />
                </Button>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}

function ProjectRow({ project, onOpen }: { project: ResearchProjectSummary; onOpen: () => void }) {
  return (
    <Button type="button" variant="ghost" className="project-row" onClick={onOpen}>
      <span className="project-row-mark"><Layers3 size={17} /></span>
      <span className="project-row-copy">
        <strong>{project.name}</strong>
        <small>{project.canonicalUrl}</small>
      </span>
      <span className="project-row-counts">{project.sourceCount} sources · {project.evidenceCount} evidence</span>
      <ChevronRight size={15} aria-hidden="true" />
    </Button>
  );
}

function SourceCoverage({ sources }: { sources: ProjectSource[] }) {
  const byKind = new Map(sources.map((source) => [source.kind, source]));
  const entries = [
    { kind: "website" as const, label: "Website", icon: Globe2 },
    { kind: "github" as const, label: "GitHub", icon: Github },
  ];

  return (
    <div className="source-coverage-list">
      {entries.map(({ kind, label, icon: Icon }) => {
        const source = byKind.get(kind);
        return (
          <div className="signal-row" key={kind}>
            <span className={`signal-glyph ${kind === "github" ? "github-glyph" : "website-glyph"}`}><Icon size={15} /></span>
            <span>{label}</span>
            <span className={`signal-status status-${source?.status ?? "unchecked"}`}>{statusText(source?.status ?? "unchecked")}</span>
          </div>
        );
      })}
    </div>
  );
}

function ProjectsView({
  projects,
  isLoading,
  onOpen,
}: {
  projects: ResearchProjectSummary[];
  isLoading: boolean;
  onOpen: (id: string) => void;
}) {
  if (isLoading) return <div className="empty-view-panel" role="status">Loading saved research…</div>;
  if (projects.length === 0) {
    return (
      <div className="empty-view-panel">
        <span className="empty-icon"><Layers3 size={20} strokeWidth={1.5} /></span>
        <h2>No saved projects</h2>
        <p>Start with a project URL to create your first research record.</p>
      </div>
    );
  }
  return <div className="project-list project-list-full">{projects.map((project) => <ProjectRow key={project.id} project={project} onOpen={() => onOpen(project.id)} />)}</div>;
}

function ProjectOverview({
  workspace,
  sourceById,
  onBuildReport,
  isGeneratingReport,
}: {
  workspace: ResearchProjectWorkspace;
  sourceById: Map<string, ProjectSource>;
  onBuildReport: () => void;
  isGeneratingReport: boolean;
}) {
  const latestEvidence = [...workspace.evidence].slice(-4).reverse();
  return (
    <section className="selected-project-section" aria-labelledby="selected-project-title">
      <div className="section-header">
        <div>
          <div className="section-index">04 <span>·</span> PROJECT RECORD</div>
          <h2 id="selected-project-title">{workspace.project.name}</h2>
        </div>
        <a className="project-url-link" href={workspace.project.canonicalUrl} target="_blank" rel="noreferrer">Open project <ArrowRight size={13} /></a>
      </div>
      <p className="project-summary">{workspace.project.summary ?? "No project description was present in the collected public sources."}</p>
      <div className="project-metrics">
        <div><span>Sources</span><strong>{workspace.sources.length}</strong></div>
        <div><span>Evidence items</span><strong>{workspace.evidence.length}</strong></div>
        <div><span>Last checked</span><strong>{formatDate(workspace.project.updatedAt)}</strong></div>
      </div>

      <div className="overview-columns">
        <div className="overview-block">
          <div className="section-index">LATEST EVIDENCE</div>
          {latestEvidence.length > 0 ? latestEvidence.map((item) => (
            <EvidenceRow key={item.id} item={item} source={sourceById.get(item.sourceId)} compact />
          )) : <p className="muted-copy">No evidence was collected from the checked sources.</p>}
        </div>
        <div className="overview-block report-preview">
          <div className="section-index">INTELLIGENCE</div>
          {workspace.report ? (
            <>
              <p>{workspace.report.summary}</p>
              <CitationLinks evidenceIds={workspace.report.summaryEvidenceIds} workspace={workspace} />
              <span className="report-date">Updated {formatDate(workspace.report.createdAt)}</span>
            </>
          ) : (
            <>
              <p>{workspace.evidence.length > 0 ? "Collected evidence is ready for a cited intelligence report." : "Collect public evidence before generating an intelligence report."}</p>
              <Button type="button" variant="outline" disabled={workspace.evidence.length === 0 || isGeneratingReport} onClick={onBuildReport}>
                {isGeneratingReport ? "Generating report…" : "Generate report"} <Sparkles size={14} />
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function ResearchView({
  view,
  workspace,
  sourceById,
  onBuildReport,
  isGeneratingReport,
}: {
  view: WorkspaceView;
  workspace: ResearchProjectWorkspace;
  sourceById: Map<string, ProjectSource>;
  onBuildReport: () => void;
  isGeneratingReport: boolean;
}) {
  if (view === "Sources") {
    return (
      <section className="research-detail-section">
        <div className="section-header"><div><div className="section-index">SOURCE RECORD</div><h2>{workspace.sources.length} sources</h2></div></div>
        <div className="source-detail-list">
          {workspace.sources.map((source) => <SourceRow key={source.id} source={source} />)}
        </div>
      </section>
    );
  }

  if (view === "Timeline") {
    const timeline = [...workspace.evidence].sort((a, b) => {
      const dateA = a.publishedAt ?? a.observedAt;
      const dateB = b.publishedAt ?? b.observedAt;
      return dateA.localeCompare(dateB);
    });
    return (
      <section className="research-detail-section">
        <div className="section-header"><div><div className="section-index">PUBLIC HISTORY</div><h2>Evidence timeline</h2></div><span className="item-count">{timeline.length} EVENTS</span></div>
        {timeline.length > 0 ? <div className="evidence-timeline">{timeline.map((item) => <EvidenceRow key={item.id} item={item} source={sourceById.get(item.sourceId)} />)}</div> : <EmptyEvidence />}
      </section>
    );
  }

  if (view === "Reports") {
    return (
      <section className="research-detail-section report-view">
        <div className="section-header"><div><div className="section-index">EVIDENCE-GROUNDED SYNTHESIS</div><h2>Intelligence report</h2></div>
          {!workspace.report && <Button type="button" disabled={workspace.evidence.length === 0 || isGeneratingReport} onClick={onBuildReport}>{isGeneratingReport ? "Generating…" : "Generate report"} <Sparkles size={14} /></Button>}
        </div>
        {workspace.report ? <ReportContent report={workspace.report} workspace={workspace} /> : <EmptyReport evidenceCount={workspace.evidence.length} />}
      </section>
    );
  }

  return <ProjectsView projects={[]} isLoading={false} onOpen={() => {}} />;
}

function SourceRow({ source }: { source: ProjectSource }) {
  const Icon = source.kind === "github" ? Github : Globe2;
  return (
    <div className="source-detail-row">
      <span className={`signal-glyph ${source.kind === "github" ? "github-glyph" : "website-glyph"}`}><Icon size={16} /></span>
      <div className="source-detail-copy">
        <strong>{source.title}</strong>
        {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.url}</a> : <span className="muted-copy">No public URL discovered</span>}
        {source.detail && <small>{source.detail}</small>}
      </div>
      <div className="source-detail-status">
        <span className={`status-mark status-mark-${source.status}`} />
        <span>{statusText(source.status)}</span>
        {source.checkedAt && <small>Checked {formatDate(source.checkedAt)}</small>}
      </div>
    </div>
  );
}

function EvidenceRow({ item, source, compact = false }: { item: EvidenceItem; source?: ProjectSource | undefined; compact?: boolean | undefined }) {
  const date = item.publishedAt ?? item.observedAt;
  return (
    <article className={`evidence-row${compact ? " is-compact" : ""}`} id={`evidence-${item.id}`}>
      <div className="evidence-date"><time dateTime={date}>{formatDate(date)}</time><span>{item.publishedAt ? "Published" : "Observed"}</span></div>
      <div className="evidence-copy">
        <div className="evidence-kind">{source?.title ?? "Public source"} <span>·</span> {item.evidenceKind}</div>
        <h3>{item.title}</h3>
        <p>{item.excerpt}</p>
        <a className="evidence-source-link" href={item.sourceUrl} target="_blank" rel="noreferrer">Open supporting source <ArrowRight size={12} /></a>
      </div>
    </article>
  );
}

function CitationLinks({ evidenceIds, workspace }: { evidenceIds: string[]; workspace: ResearchProjectWorkspace }) {
  const evidenceById = new Map(workspace.evidence.map((item) => [item.id, item]));
  return (
    <div className="citation-links" aria-label="Supporting evidence">
      {evidenceIds.map((id) => {
        const evidence = evidenceById.get(id);
        if (!evidence) return null;
        const source = workspace.sources.find((item) => item.id === evidence.sourceId);
        return <a key={id} href={evidence.sourceUrl} target="_blank" rel="noreferrer">{source?.title ?? "Source"} · {evidence.title}</a>;
      })}
    </div>
  );
}

function ReportContent({ report, workspace }: { report: NonNullable<ResearchProjectWorkspace["report"]>; workspace: ResearchProjectWorkspace }) {
  return (
    <div className="report-content">
      <div className="report-summary">
        <div className="report-kicker"><CheckCircle2 size={15} /> SUMMARY</div>
        <p>{report.summary}</p>
        <CitationLinks evidenceIds={report.summaryEvidenceIds} workspace={workspace} />
      </div>
      <div className="report-claims">
        <div className="section-index">SOURCE-BACKED CONCLUSIONS</div>
        {report.claims.map((claim) => <ClaimRow key={claim.id} claim={claim} workspace={workspace} />)}
      </div>
      <div className="report-unknowns">
        <div className="section-index">UNKNOWNS</div>
        {report.unknowns.length > 0 ? <ul>{report.unknowns.map((unknown, index) => <li key={`${unknown}-${index}`}>{unknown}</li>)}</ul> : <p>No material gaps were flagged in the collected evidence.</p>}
      </div>
      <p className="report-date">Generated {formatDate(report.createdAt)}</p>
    </div>
  );
}

function ClaimRow({ claim, workspace }: { claim: SynthesisClaim; workspace: ResearchProjectWorkspace }) {
  return (
    <article className="report-claim">
      <p>{claim.statement}</p>
      <CitationLinks evidenceIds={claim.evidenceIds} workspace={workspace} />
    </article>
  );
}

function EmptyEvidence() {
  return <div className="empty-view-panel"><span className="empty-icon"><Clock3 size={20} strokeWidth={1.5} /></span><h2>No dated evidence yet</h2><p>History appears here when a public source exposes dated project activity.</p></div>;
}

function EmptyReport({ evidenceCount }: { evidenceCount: number }) {
  return <div className="empty-view-panel"><span className="empty-icon"><FileText size={20} strokeWidth={1.5} /></span><h2>{evidenceCount > 0 ? "No report yet" : "No evidence to synthesize"}</h2><p>{evidenceCount > 0 ? "Generate a report from the collected evidence." : "The report stays unavailable until a source provides evidence."}</p></div>;
}

function statusText(status: SourceStatus): string {
  if (status === "available") return "Available";
  if (status === "unavailable") return "Unavailable";
  return "Not checked";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
}