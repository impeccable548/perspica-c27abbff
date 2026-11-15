import { createFileRoute } from "@tanstack/react-router";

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
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Perspica</p>
      <h1 className="mt-4 max-w-3xl text-5xl font-semibold text-foreground">
        Agent-powered intelligence for web2 and web3 projects
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">
        Research, monitor and understand any project, on-chain or off, with AI agents.
      </p>
    </main>
  );
}
