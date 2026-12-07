---
name: agent-worktree-loop
description: Runs this repo's agent workflow with git worktrees, babyproofing, sandbox environments, recursive check-learn-improve loops, parallel same-project agents, and a final combine. Use whenever changing, reviewing, or verifying the portfolio, spawning multiple agents, merging parallel work, testing locally, or when the user mentions git worktree, babyproof, sandbox, recursive agent loops, or combining parallel output.
---

# Agent worktree loop

Canonical recipe, kept as specified:

Use git worktree, babyproof the project, have recursive loops of agents checking, learning, and improving, if multiple agents are being used give each the same project so they can work parallel, and then at the end combine the project. Also use sandbox environments to test things.

## When to run

- Any edit, verification, or multi-agent job in this repository.
- Skip isolation only for a read-only question that changes no files.

## 1. Babyproof the project

Do this on the primary checkout before spawning writers or editing files.

1. Record `git status --short`, current branch, HEAD SHA, and `git worktree list`.
2. If the primary tree is dirty, treat those files as protected user state. Do not stash, reset, or overwrite them unless the user asked.
3. Capture the done check for the current request. If the user did not name one, use: requested behavior works, `npm run lint` is clean, `npm run test:research` passes when research files changed, `npm run build` succeeds for site changes, and the live identity still matches current `src/App.jsx` plus `index.html`.
4. Protect site identity unless the user asked to change it: title `Jesus Bustillos-Molina — AI Systems / Cybersecurity`, skip link, `#main`, `#top`, `#work`, `#about`, `#contact`, research cards, contact mailto, and GitHub Pages base `/jbusty.github.io/`.
5. Do not commit, push, force-push, skip hooks, or rewrite git config unless the user asked.
6. Keep `.worktrees/` and `.sandbox/` untracked. Each worktree is a full checkout of this same project.

Babyproof fails if the primary tree is dirty in a way that would hide or clobber user work, or if the done check is still vague. Fix that before writers start.

## 2. Give every parallel agent the same project

When two or more agents write:

1. Create one git worktree per writing agent from the same base commit:
   `git worktree add -b agent/<task>-<n> .worktrees/<task>-<n> <base>`
2. Confirm each worktree contains the same project root files (`package.json`, `src/`, `index.html`).
3. Put the full task, done check, babyproof notes, and owned surface in that agent's prompt. Point it at its worktree path. Tell it to edit only inside that worktree.
4. Prefer split ownership when the task allows it (layout, motion, research pages, verification). If two agents must touch one file, keep them sequential on that file after combine, or give them non-overlapping regions and merge by hand.
5. In T3 Code, spawn isolated checkouts with `delegate_task` and worktree isolation. Do not hand-build a child's checkout in the shell when the platform already created it. Use native `Task` only when the child stays on this provider and does not need its own worktree.
6. Children do their own work. They start no nested subagents unless their brief says to.

Read-only checkers may share the primary tree. Writers may not.

## 3. Test in a sandbox environment

Every writing worktree gets its own sandbox. Test there before touching the primary checkout or the live site.

1. In that worktree, install dependencies if `node_modules` is missing: `npm install`.
2. Run static checks in the sandbox: `npm run lint`, plus `npm run test:research` when research files changed.
3. Build a production-like sandbox: `npm run build`. Fail the sandbox if the build fails.
4. Serve that build with `npm run preview -- --host 127.0.0.1 --port <port> --strictPort`. Give each parallel agent a unique port starting at `4173`, `4174`, `4175`, and so on.
5. Open `http://127.0.0.1:<port>/jbusty.github.io/` in a headless browser or the requested preview tool. Check the page actually loaded.
6. Exercise the changed flow at desktop `1280×800` and phone `390×844`. Record overflow, broken nav, unreadable type, and identity mismatches.
7. Write evidence under `.sandbox/<task>-<n>/` (screenshots, dump-dom, command output). Do not delete that evidence during cleanup.
8. Stop only the sandbox server this run started. Never kill a process by name.
9. The live site `https://jesusmbm.github.io/jbusty.github.io/` is production. Use it read-only, and only after the combined sandbox already passed. Follow `verify-jbusty` for published-site checks. Never mutate the live instance.

A sandbox check fails if the local URL is down, the build did not include the change, or the tested viewport is only desktop.

## 4. Recursive check → learn → improve loops

Each writer, then the parent after combine, repeats:

```
Task Progress:
- [ ] Check: run the done check and record exact failures
- [ ] Learn: name the smallest cause and the next change
- [ ] Improve: apply only that change
- [ ] Re-check: rerun the same checks
- [ ] Stop: only when the done check passes and a review pass finds no material defect
```

Rules for the loop:

- A check must be able to fail. "Looks good" is not a check. Use lint, tests, build, sandbox DOM/identity, mobile overflow, or the user's named proof.
- Learning writes the failure, the cause, and the next edit. Carry those notes into the next loop.
- Improve one defect class per pass so the next check can prove the fix.
- UI work checks the sandbox at desktop and a phone-width viewport. Look for overflow, unreadable type, and broken nav.
- After a failed check, loop again in the same sandbox. Do not skip to combine or handback with a known failure.
- Cap a loop when the same check fails twice with the same cause; then change approach or report the blocker.

A review pass uses a fresh checker against the worktree sandbox result. Small findings get fixed in the same loop. New review agents are new tasks, not follow-up messages to the old writer.

## 5. Combine the project

The parent agent combines. Children do not merge into `main`.

1. Wait until every writing worktree has a passing sandbox loop, or a written blocker.
2. Diff each worktree against the shared base commit.
3. Apply those diffs onto the primary checkout in a deliberate order: shared layout/tokens first, then feature surfaces, then verification/docs.
4. Resolve conflicts by keeping the combined done check true. Re-read both sides; do not drop a passing fix to make a merge easy.
5. Start a fresh sandbox on the **combined** tree and run the recursive check-learn-improve loop until it passes.
6. Re-run babyproof: status, identity, sandbox lint/tests/build, and the user's done check.
7. Stop sandbox servers this run started. Remove finished worktrees with `git worktree remove` after the combine is verified. Leave user dirty files and `.sandbox/` evidence untouched.
8. Commit or push only if the user asked.

## 6. Single-agent jobs

One writer still babyproofs, then works in one worktree or the primary tree if it is clean, then tests in a sandbox, runs the recursive loop, then babyproofs again. Parallel isolation starts as soon as a second writer is added.

## Done

The request is done when:

- every writing agent had the same full project
- each writer tested in its own sandbox and finished its check-learn-improve loop
- results were combined into one tree
- the combined tree passed the same sandbox loop and babyproof checks
- the primary checkout has no leftover half-merge or colliding agent edits
