import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  BookOpenText,
  CircleHelp,
  Clock3,
  FileText,
  Github,
  Globe2,
  Layers3,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeProjectUrl } from "@/lib/research-model";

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
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);

  const startResearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice("");
    try {
      const normalizedUrl = normalizeProjectUrl(projectUrl);
      setProjectUrl(normalizedUrl);
      setNotice("Research is not available yet. Your URL has not been saved.");
      setNoticeIsError(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Enter a valid public project URL.");
      setNoticeIsError(true);
    }
  };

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
          <div className="account-avatar" aria-hidden="true">P</div>
          <div className="account-copy">
            <span>Personal workspace</span>
            <small>Account setup pending</small>
          </div>
          <CircleHelp size={16} aria-hidden="true" />
        </div>
      </aside>

      <main className="workspace-main" id="workspace">
        <header className="workspace-topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{activeView}</strong></div>
          <div className="topbar-state"><span className="state-dot" />Research desk</div>
        </header>

        {activeView === "Overview" ? (
          <div className="workspace-content">
            <section className="page-heading">
              <div className="eyebrow"><span className="eyebrow-dot" />PROJECT INTELLIGENCE</div>
              <h1>Research a project.</h1>
              <p>Start with a public URL. The evidence comes first.</p>
            </section>

            <section className="intake-panel" aria-labelledby="intake-title">
              <div className="intake-heading">
                <div>
                  <div className="section-index">01 <span>·</span> PROJECT INTAKE</div>
                  <h2 id="intake-title">Where should we look?</h2>
                </div>
                <span className="intake-type"><Globe2 size={14} /> PUBLIC SIGNALS</span>
              </div>

              <form className="intake-form" onSubmit={startResearch}>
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
                        setNotice("");
                      }}
                      aria-describedby="project-url-help"
                    />
                  </div>
                  <Button type="submit" className="research-button">
                    Start research <ArrowRight size={16} />
                  </Button>
                </div>
                <div className="form-footnote" id="project-url-help">
                  <span><Globe2 size={13} /> Website</span>
                  <span className="footnote-divider" />
                  <span><Github size={13} /> GitHub</span>
                  <span className="footnote-spacer" />
                  <span className="read-only-note"><Activity size={13} /> Public sources only</span>
                </div>
                {notice && <p className="intake-notice" role="status" data-error={noticeIsError}>{notice}</p>}
              </form>
            </section>

            <section className="workspace-lower" aria-label="Research workspace">
              <div className="projects-section">
                <div className="section-header">
                  <div>
                    <div className="section-index">02 <span>·</span> YOUR RESEARCH</div>
                    <h2>Recent projects</h2>
                  </div>
                  <span className="item-count">0 PROJECTS</span>
                </div>
                <div className="empty-projects">
                  <div className="empty-icon"><Layers3 size={20} strokeWidth={1.5} /></div>
                  <h3>No projects yet</h3>
                  <p>Your saved research will appear here.</p>
                </div>
              </div>

              <aside className="signals-panel" aria-label="Source coverage">
                <div className="section-index">03 <span>·</span> SOURCE COVERAGE</div>
                <h2>Signals, not silos.</h2>
                <p>One project. Whatever public sources it actually has.</p>
                <div className="signal-row"><span className="signal-glyph website-glyph"><Globe2 size={15} /></span><span>Website</span><span className="signal-status">Not checked</span></div>
                <div className="signal-row"><span className="signal-glyph github-glyph"><Github size={15} /></span><span>GitHub</span><span className="signal-status">Not checked</span></div>
                <div className="signal-row"><span className="signal-glyph history-glyph"><Clock3 size={15} /></span><span>Public history</span><span className="signal-status">Not checked</span></div>
              </aside>
            </section>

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
          </div>
        ) : (
          <EmptyView view={activeView} onBack={() => setActiveView("Overview")} />
        )}
      </main>
    </div>
  );
}

function EmptyView({ view, onBack }: { view: Exclude<WorkspaceView, "Overview">; onBack: () => void }) {
  const Icon = view === "Timeline" ? Clock3 : view === "Reports" ? FileText : view === "Sources" ? Globe2 : BookOpenText;

  return (
    <div className="workspace-content secondary-view">
      <div className="page-heading">
        <div className="eyebrow"><span className="eyebrow-dot" />RESEARCH DESK</div>
        <h1>{view}</h1>
        <p>Nothing to show yet.</p>
      </div>
      <div className="empty-view-panel">
        <span className="empty-icon"><Icon size={20} strokeWidth={1.5} /></span>
        <h2>No {view.toLowerCase()} to display</h2>
        <p>Start with a project to build a traceable research record.</p>
        <Button type="button" variant="outline" onClick={onBack}>
          Back to overview <ArrowRight size={15} />
        </Button>
      </div>
    </div>
  );
}