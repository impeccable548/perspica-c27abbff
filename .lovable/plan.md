# Perspica Project Intelligence Foundation

## Product flow
Build the first screen around one cross-domain workflow: **Project URL → Discovery → Sources → Evidence → Analysis → Intelligence → Report**. Start from a project URL; do not ask users to select Web2 or Web3. Present one research workspace that discovers which public signals exist for that project.

## V1 experience
- Replace the legacy decoder-first page with a working project discovery workspace and a clear URL intake.
- Show a project profile, available website and public GitHub sources, dated project history, a chronological evidence timeline, and a concise intelligence report.
- Make evidence inspectable: every conclusion links to its source and supporting evidence. Separate observed facts, analysis, and unknowns; never present an unsupported inference as evidence.
- Keep the discovery experience honest about unavailable sources and incomplete coverage. Do not imply that a source was checked when it was not.
- Implement the initial website and GitHub discovery paths, not every future connector. Keep their boundaries extensible for additional public signals.

## Foundation and scope
- Define shared project, source, evidence, timeline event, analysis, and report shapes. Model source capabilities and provenance consistently, without Web2/Web3-specific product forks.
- Use the existing TanStack Start app and shared design-system scaffolding. Retain useful utilities; retire decoder-only UI and endpoint code rather than using it to shape the new product.
- Use Lovable Cloud for saved projects and research history. Use Lovable AI Gateway for evidence-grounded synthesis only after the evidence pipeline is established; keep claims traceable to collected evidence.
- Do not add credentials, private integrations, wallet features, or unsupported claims. Do not build all future integrations in V1.

## Verify
- Check URL intake, source availability and provenance, evidence-to-report citations, empty/unavailable-source states, and mobile layout.
- Run focused tests for source normalization and the rule that every generated conclusion cites collected evidence; inspect route metadata and preview errors.
- Update the migration ledger to mark the old decoder as legacy reference, not a pending capability, and update the roadmap when the new foundation is complete.
