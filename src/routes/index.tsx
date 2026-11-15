import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Copy,
  ExternalLink,
  Fingerprint,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DecoderInstruction = {
  index: number;
  program: string;
  action: string;
  description: string;
};

type DecoderFlag = {
  severity: string;
  title: string;
  description: string;
};

type DecodeData = {
  signature: string;
  risk: { level: string; score: number; label: string };
  summary: string;
  instructions: DecoderInstruction[];
  flags: DecoderFlag[];
  balanceChanges: Array<{ asset: string; before: string; after: string; delta: string }>;
};

type DecodeResponse = { success: boolean; data?: DecodeData; error?: { message: string } };

const sampleTransactions = [
  {
    type: "DEX SWAP",
    title: "A clean Jupiter swap",
    signature: "5K2M6w9cVq8nY3rT1aP7sH4jL6uE2xB9mQ8kD3fG5zR1",
    change: "−0.42 SOL  +74.19 USDC",
    status: "Looks standard",
    tone: "safe",
  },
  {
    type: "TOKEN TRANSFER",
    title: "A wallet-to-wallet transfer",
    signature: "3vQd9Jm2A7wL8nR4pX5kC1eH6sT0zU9bG4yF8iD2oP7",
    change: "−250 USDC",
    status: "No issues found",
    tone: "safe",
  },
  {
    type: "PROGRAM INTERACTION",
    title: "A transaction worth a second look",
    signature: "4jN8xK1qB6vR3mY7sP2cL9hT5eW0aF8dG6uZ1iS3oQ",
    change: "Authority requested",
    status: "Review carefully",
    tone: "caution",
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Perspica — Agent-powered project intelligence" },
      { name: "description", content: "AI agents that research, monitor and score web2 and web3 projects." },
      { property: "og:title", content: "Perspica — Agent-powered project intelligence" },
      { property: "og:description", content: "AI agents that research, monitor and score web2 and web3 projects." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [signature, setSignature] = useState("");
  const [result, setResult] = useState<DecodeData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const decodeTransaction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResult(null);
    if (!signature.trim()) {
      setError("Paste a transaction signature to begin.");
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch("/api/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature }),
      });
      const payload = (await response.json()) as DecodeResponse;
      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.error?.message || "We could not decode that transaction.");
      }
      setResult(payload.data);
      window.setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (decodeError) {
      setError(decodeError instanceof Error ? decodeError.message : "We could not decode that transaction.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadSample = (sample: (typeof sampleTransactions)[number]) => {
    setSignature(sample.signature);
    setError("");
    document.getElementById("decoder")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <main id="top" className="perspica-page">
      <header className={cn("site-header", scrolled && "header-scrolled")}>
        <div className="nav-wrap">
          <Logo />
          <nav className={cn("desktop-nav", menuOpen && "mobile-nav-open")}>
            <NavLink href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</NavLink>
            <NavLink href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</NavLink>
            <a className="nav-cta" href="#decoder" onClick={() => setMenuOpen(false)}>Try it free <ArrowUpRight size={15} /></a>
          </nav>
          <Button className="menu-toggle" variant="ghost" size="icon" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-glow" />
        <div className="hero-grid" />
        <div className="hero-content">
          <Reveal><div className="eyebrow"><span className="eyebrow-mark"><Sparkles size={12} /></span>Transaction intelligence for Solana</div></Reveal>
          <Reveal delay={80}><h1>Know what you&apos;re<br /><span>signing.</span></h1></Reveal>
          <Reveal delay={160}><p className="hero-copy">Paste any Solana transaction. Get the full story in plain English — including the parts a block explorer leaves out.</p></Reveal>
          <Reveal delay={240}>
            <form className="decode-form" id="decoder" onSubmit={decodeTransaction}>
              <div className={cn("input-shell", error && "input-error")}>
                <Fingerprint size={19} strokeWidth={1.4} />
                <input type="text" value={signature} onChange={(event) => { setSignature(event.target.value); setError(""); }} placeholder="Paste a transaction signature" aria-label="Solana transaction signature" spellCheck={false} />
                <Button type="submit" disabled={isLoading}>{isLoading ? "Reading…" : "Decode"}{!isLoading && <ArrowRight size={16} />}</Button>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="form-note"><ShieldCheck size={13} />No wallet connection required · read-only</div>
            </form>
          </Reveal>
        </div>
        <div className="hero-meta"><span>01 / 03</span><span className="hero-line" /><span>Scroll to explore</span><ChevronDown size={14} /></div>
      </section>

      {result && <section className="result-section" id="result"><DecodeResult result={result} onClose={() => setResult(null)} /></section>}

      <section className="signal-section section-padding" id="how-it-works">
        <div className="content-width">
          <Reveal><SectionLabel number="01">The signal, not the noise</SectionLabel></Reveal>
          <div className="signal-intro">
            <Reveal delay={80}><h2>Blockchain data was never designed for humans.</h2></Reveal>
            <Reveal delay={160}><p>Explorers show you what happened. Perspica helps you understand why it happened — and whether you should trust it.</p></Reveal>
          </div>
          <Reveal delay={240}>
            <div className="principles-grid">
              <div className="principle"><span className="principle-number">01</span><Fingerprint size={23} strokeWidth={1.2} /><h3>See every instruction</h3><p>We translate program calls, account changes, and token movements into one readable timeline.</p></div>
              <div className="principle"><span className="principle-number">02</span><ShieldCheck size={23} strokeWidth={1.2} /><h3>Spot what feels off</h3><p>Potentially risky approvals, unfamiliar programs, and unusual destinations surface at a glance.</p></div>
              <div className="principle"><span className="principle-number">03</span><Zap size={23} strokeWidth={1.2} /><h3>Move with confidence</h3><p>Clear context before you sign means fewer surprises after the transaction is final.</p></div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="examples-section section-padding">
        <div className="content-width">
          <Reveal><div className="examples-heading"><SectionLabel number="02">A clearer view</SectionLabel><p>Some of the transactions Perspica can make sense of.</p></div></Reveal>
          <div className="examples-list">
            {sampleTransactions.map((sample, index) => <Reveal key={sample.title} delay={index * 100}>
              <Button className="example-card" variant="ghost" onClick={() => loadSample(sample)}>
                <div className="example-top"><span className="example-type">{sample.type}</span><ArrowUpRight size={16} strokeWidth={1.5} /></div>
                <h3>{sample.title}</h3>
                <div className="example-bottom"><span className="example-change">{sample.change}</span><StatusPill tone={sample.tone}>{sample.status}</StatusPill></div>
              </Button>
            </Reveal>)}
          </div>
        </div>
      </section>

      <section className="pricing-section section-padding" id="pricing">
        <div className="content-width">
          <Reveal><SectionLabel number="03">Simple by design</SectionLabel></Reveal>
          <div className="pricing-wrap">
            <Reveal delay={80}><div><h2>Clarity should be<br /><span>accessible.</span></h2><p>Start with the tools you need to make better decisions on-chain. No account. No credit card. No noise.</p></div></Reveal>
            <Reveal delay={160}><div className="pricing-card">
              <div className="pricing-card-top"><span className="pricing-tier">Perspica / Free</span><span className="pricing-symbol">∞</span></div>
              <div className="price"><span>$</span>0 <small>forever</small></div>
              <div className="gold-divider" />
              <ul><li><Check size={15} />Unlimited transaction previews</li><li><Check size={15} />Plain-English explanations</li><li><Check size={15} />Suspicious behavior flags</li></ul>
              <a className="pricing-button" href="#decoder">Decode a transaction <ArrowRight size={15} /></a>
            </div></Reveal>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-top content-width"><Logo compact /><p>Understand the chain.</p><a className="x-link" href="https://x.com" target="_blank" rel="noreferrer">Follow on X <ArrowUpRight size={15} /></a></div>
        <div className="footer-bottom content-width"><span>© 2024 Perspica Intelligence</span><span>Built for the Solana ecosystem</span></div>
      </footer>
    </main>
  );
}

function Logo({ compact = false }: { compact?: boolean }) {
  return <a className={cn("brand", compact && "brand-compact")} href="#top" aria-label="Perspica home"><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span className="brand-name">perspica</span></a>;
}

function NavLink({ href, children, onClick }: { href: string; children: ReactNode; onClick: () => void }) {
  return <a className="nav-link" href={href} onClick={onClick}>{children}</a>;
}

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    setVisible(false);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={cn("reveal", visible && "reveal-visible", className)} style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}>{children}</div>;
}

function StatusPill({ tone = "safe", children }: { tone?: string; children: ReactNode }) {
  return <span className={cn("status-pill", `status-${tone}`)}><span className="status-dot" />{children}</span>;
}

function SectionLabel({ children, number }: { children: ReactNode; number: string }) {
  return <div className="section-label"><span className="section-number">{number}</span><span>{children}</span></div>;
}

function DecodeResult({ result, onClose }: { result: DecodeData; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const copySignature = async () => {
    try {
      await navigator.clipboard.writeText(result.signature);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { setCopied(false); }
  };
  return <div className="result-shell" role="status" aria-live="polite"><div className="result-card">
    <div className="result-header"><div><div className="eyebrow eyebrow-gold">Decoded transaction</div><h2>{result.risk.label}</h2></div><Button className="icon-button" variant="ghost" size="icon" onClick={onClose} aria-label="Close decoded result"><X size={17} strokeWidth={1.5} /></Button></div>
    <div className="result-summary"><div className="risk-orbit"><div className="risk-orbit-inner"><span>{result.risk.score}</span><small>risk</small></div></div><p>{result.summary}</p></div>
    <div className="signature-row"><span>{result.signature}</span><Button className="copy-button" variant="ghost" onClick={copySignature}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy"}</Button></div>
    <div className="result-grid"><div className="result-panel instructions-panel"><div className="panel-heading"><span>What happened</span><span className="panel-meta">{result.instructions.length} actions</span></div><div className="instruction-list">{result.instructions.map((instruction) => <div className="instruction-item" key={`${instruction.index}-${instruction.program}`}><span className="instruction-index">0{instruction.index + 1}</span><div><strong>{instruction.action}</strong><span>{instruction.program}</span><p>{instruction.description}</p></div></div>)}</div></div>
      <div className="result-panel"><div className="panel-heading"><span>Watch for</span><span className="panel-meta">{result.flags.length} flag{result.flags.length === 1 ? "" : "s"}</span></div><div className="flag-list">{result.flags.map((flag) => <div className={cn("flag-item", `flag-${flag.severity}`)} key={flag.title}><span className="flag-icon">{flag.severity === "info" ? <CircleCheck size={16} /> : <CircleAlert size={16} />}</span><div><strong>{flag.title}</strong><p>{flag.description}</p></div></div>)}</div>
        <div className="balance-list"><div className="panel-heading"><span>Balance changes</span></div>{result.balanceChanges.map((balance) => <div className="balance-row" key={balance.asset}><span>{balance.asset}</span><span>{balance.delta}</span></div>)}</div>
      </div></div>
    <div className="result-footer"><span>Mock decoder · Solana mainnet</span><a href={`https://solscan.io/tx/${result.signature}`} target="_blank" rel="noreferrer">View on Solscan <ExternalLink size={13} /></a></div>
  </div></div>;
}
