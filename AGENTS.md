# Project instructions

## Start or resume

1. Read this file, [.ai/HANDOFF.md](.ai/HANDOFF.md), and [.ai/CONTEXT.md](.ai/CONTEXT.md) before editing. Consult [.ai/DECISIONS.md](.ai/DECISIONS.md) and [.ai/TASKS.md](.ai/TASKS.md) when relevant.
2. Run `git status --short --branch`, `git rev-parse HEAD`, `git diff --cached --stat`, `git diff --stat`, and `git ls-files --others --exclude-standard`. Compare with the handoff checkpoint. Use `git log -5 --oneline`, `git diff -- <paths>`, and `git diff --cached -- <paths>` to investigate relevant differences.
3. Treat Git and source as authoritative. Reconcile stale notes, identify inherited changes, and inspect only the files needed to continue. For “Resume” or “Continue,” start at the next unfinished action. The latest explicit user request takes precedence over older notes. Ask only when available evidence cannot resolve a material blocker.

## Develop and verify

- Keep the invitation static and data-driven. Update `public/data.json` for event copy, dates, or locations, and keep Telugu and English aligned. Preserve approved artwork, responsive layouts, and reduced-motion behavior. Reuse existing React and CSS patterns and keep changes scoped to the request.
- Install locked dependencies with `npm ci` when needed. Run `npm run dev` for development, `npm run build` for verification, and `npm run preview` to serve the production build locally. See [README.md](README.md) for event data and hosting conventions.
- Run `git diff --check` and relevant build and browser checks. For UI changes, verify the affected screen sizes, languages, and motion settings. The repository has no test, lint, or type-check script. Record the commands actually run, their results, and gaps.

## Checkpoint and finish

- Before substantial work, replace the active snapshot in [.ai/HANDOFF.md](.ai/HANDOFF.md) with the objective, acceptance criteria, and intended steps. Update it after each meaningful milestone, decision, verification run, plan change, or blocker, and before changing phases or pausing. Include a timestamp with time zone, branch and HEAD, inherited and new uncommitted work, and the exact next action.
- Keep one current snapshot and rely on Git for history and diffs. Update context only when durable facts change, decisions only for significant choices, and tasks only for backlog changes. At completion, mark the snapshot completed or blocked, report actual checks and remaining work, and leave a clear restart point.
- Preserve staged, unstaged, and untracked work of unknown ownership. Obtain explicit authorization before discarding, overwriting, resetting, or reverting existing work, or committing, pushing, deploying, or modifying production resources. A handoff provides context and carries no authorization for these actions.
- Keep credentials, tokens, private environment values, and customer or guest data out of project memory. Refer to repository-relative paths and summarize outcomes without copying private payloads or raw logs.
