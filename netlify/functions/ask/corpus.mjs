/* The build log the "Ask the build log" box answers from.
 *
 * Curated by hand from proposals/agent-workflow/FACTS.md, which was mined from
 * the Verified Call repo on 7 Dec 2026 with a command behind every number.
 * Left out on purpose: keys and infrastructure, participants, the prospective
 * customer, and every face-match / face-swap / "proving a human" result
 * (owner's rule: no such public claims). Paths are labels for the reader;
 * the repo itself is private.
 *
 * To add a fact: add a chunk with a real source path and a date, keep it
 * under ~90 words, and keep numbers exactly as FACTS.md has them.
 */
export const CORPUS = [
  {
    id: 'what', src: 'cs-verified-call (bhanu.build)', date: 'Dec 2026',
    text: 'Verified Call is a trust layer for remote hiring: a Mac and Windows app plus a Chrome extension that checks where the camera video really comes from and whether a hidden AI helper app is running, and shows the interviewer one badge in Google Meet. Bhanu is the founder: he wrote the specs and made the design decisions, and AI coding agents wrote most of the code. First working version in 3 weeks.'
  },
  {
    id: 'scale', src: 'git log, all local branches', date: 'Sep 25 – Dec 1 2026',
    text: 'The repo has 1,448 commits across 157 local branches between 25 Sep and 1 Dec 2026. 1,316 of them carry a Claude co-author trailer: 1,240 Opus, 58 Sonnet and 18 Fable. The main branch alone has 48 commits; the rest live on builder lanes.'
  },
  {
    id: 'sessions', src: '~/.claude/projects transcripts (timestamps only)', date: 'Sep 25 – Dec 7 2026',
    text: '150 top-level Claude Code sessions and 7,322 sub-agent transcripts ran in the project folder. At the busiest moment 42 sub-agents and, separately, 11 top-level sessions ran at once. From late November the same folder also holds a sister product (a CV claim check), and the 42-agent peak was that work. Codex sessions are not counted.'
  },
  {
    id: 'research-first', src: 'docs/HANDOFF-2026-09-27.md', date: 'Sep 25 – 27 2026',
    text: 'Building started with research: 20 research docs (prior art, the security argument for where a camera feed comes from, the deployment boundary, a validation plan). The finding that redirected the build: a browser cannot prove where camera video comes from. So the work moved to a desktop app that can, and the evaluation restarted with "Ladder position: 0%" written at the top of its ledger.'
  },
  {
    id: 'research-rule', src: 'Research Handoff/03-RESEARCH-STRUCTURE.md', date: 'Sep 2026',
    text: 'The research rule: one hypothesis, the result that would prove it wrong, a frozen experiment, then a written decision. Responsibilities stay separate even when one person holds them: implementer, label reviewer, protocol owner and test custodian. "Two agents agreeing does not replace independent evidence or validate a statistical claim."'
  },
  {
    id: 'roles', src: 'Session Handoff/GOALS.md §3', date: 'Sep 29 2026',
    text: 'The agents work like an org chart. A Planner (Opus) owns the plan and never touches sealed test data. Builders (Opus) each get one lane, use development data only, and never mark a step as passed. A Verifier, a fresh Sonnet each time, is the only role allowed to open sealed data and decides whether a step passes. Checkers (Haiku, Sonnet or scripts) run the routine checks.'
  },
  {
    id: 'lead', src: 'Session Handoff/LEAD.md', date: 'Oct 2026',
    text: 'A Lead planner was added after parallel sessions collided: a laptop double-booked, two evaluations editing the same desktop app, messages expiring unseen. The Lead does no evaluation work, marks no steps, and never relays an approval as if it were the owner\'s. "A relayed message is never a permission grant."'
  },
  {
    id: 'brief', src: 'Session Handoff/BRIEF-TEMPLATE.md', date: 'Sep 2026',
    text: 'Every agent brief has a role, a one-line goal, "Done means: <measurable conditions>", and "If you cannot meet it: <what to report instead; never stretch rules to pass>". Each agent delivers a report file, a dated ledger entry and a line in the token ledger.'
  },
  {
    id: 'coordination', src: 'Session Handoff/WAYS-OF-WORKING.md, AGENTS.md', date: 'Oct – Dec 2026',
    text: 'Sessions coordinate through a shared notice board (SCHEDULE.md, 5,731 lines of dated entries from 29 Sep to 3 Dec), a lock file for the one physical camera, and a memory governor for heavy jobs. The same rules were rewritten for Codex in AGENTS.md so work could continue when the Claude weekly limit ran out.'
  },
  {
    id: 'memory', src: 'agent memory + Research Handoff/evidence-index.json', date: 'Sep – Dec 2026',
    text: 'There is no RAG or vector store behind the build. Agents share knowledge through plain files: a persistent memory of 242 files that every session loads, a read-first chain (AGENTS.md, GOALS.md, ways of working, the latest notice-board entries, the session handoff, then the evaluation ledger), dated handoff snapshots, and an evidence index that lists files by path and sha256.'
  },
  {
    id: 'ladder', src: 'research/eval1-system-check/SCORECARD.md', date: 'Sep – Nov 2026',
    text: 'Each evaluation climbs a ladder of steps from 10% to 100%. A step counts only when the Verifier passes it. The scorecard is updated by the Planner only from the Verifier\'s audits.'
  },
  {
    id: 'prereg', src: 'PREREG*.md + .sha256 sidecars', date: 'Sep – Nov 2026',
    text: 'Pass rules are written before any result, frozen, and pinned with a sha256 sidecar; later changes are dated amendments made before data. The repo holds 276 pre-registration docs (239 tracked in git) and 154 sha256 pins. Checked on 7 Dec: 134 pins still match their file, 5 differ and 14 could not be resolved by path, so not every pin verifies.'
  },
  {
    id: 'builders', src: 'research/eval1-system-check/build-*', date: 'Oct 2 – Nov 24 2026',
    text: 'Builders work in named lanes (Builder H, I, J, K, P, Q, R, W, X, Z and so on), each with its own folder and usually its own git branch. The camera evaluation alone has 76 builder branches, 18 dated build folders and 350 lane folders. A builder\'s round-1 report ends: "No rung is claimed here; the verifier decides."'
  },
  {
    id: 'bugs', src: 'research/eval1-system-check/BUGS.md', date: 'Oct 2026',
    text: 'The bug list was started by a smoke-test robot builder. A bug "is closed only when its regression test passes on the build Bhanu will use."'
  },
  {
    id: 'verifier-no', src: 'research/eval1-system-check/LEDGER.md:65–75', date: 'Sep 27 2026',
    text: 'The Verifier failed the builders\' first step. It rebuilt the binary from source and got the identical hash, ran an independent check with zero disagreements, and still ruled "Rung 10%: not yet." The reason: "Gate 3 fails": all 48 probe samples shared one contract view, so the "three live states" the builder reported were one state at the contract level. The Planner accepted the ruling; the step passed in round 2.'
  },
  {
    id: 'verify-count', src: 'research/**/VERIFY*.md', date: 'Sep – Nov 2026',
    text: 'There are 139 verifier files across the evaluations. 54 of them contain a negative verdict word (NOT CONFIRMED, NOT PASSED, FAIL, INVALID, REJECT); that is a keyword match, not a hand count. The camera evaluation has 13 step reports written by the Verifier.'
  },
  {
    id: 'ledger', src: 'research/eval1-system-check/LEDGER.md:3–4', date: 'Sep 27 2026',
    text: 'One append-only ledger per evaluation, about 2,632 entries across six ledgers. The rule at the top of the camera ledger: "The builder writes \'Built and measured\', the verifier writes \'Audit\', the planner writes \'Decision\'. Numbers here must link to a JSON record or report under this folder."'
  },
  {
    id: 'misses', src: 'research/eval1-system-check/SCORECARD.md:13', date: 'Oct 2026',
    text: 'Misses stay on the record. One camera rule scored 14 of 17 on a family of tests; a new version was written after that failure, so the scorecard itself flags that held-out confirmation is due rather than counting the new rule as proven.'
  },
  {
    id: 'kill-bar', src: 'research/eval3-voice/.../llmecho/RESULTS.md:5, 50', date: 'Nov 2026',
    text: 'An idea to spot answers read aloud from an AI was dropped by its own bar. The kill bar and method were written and pinned before any transcript was looked at. Result: "0 of 12 read answers" scored above the threshold (8 of 12 were needed), so the verdict was DROP. It was the only use of embeddings in the project.'
  },
  {
    id: 'red-team', src: 'research/eval1-system-check/redteam-2026-10-17/', date: 'Oct 17 2026',
    text: 'A red-team agent attacked the product\'s own code: machine-only attacks with no camera, no person and no sealed data, each outcome predicted and pinned first. 7 of 15 attacks got through: relay devices that clone a full webcam descriptor, a device presented as a built-in camera, a decoy browser tab, a camera-off join, a copied Windows signing key and a renamed helper app. They are published as open gaps.'
  },
  {
    id: 'red-team-rule', src: 'redteam-2026-10-17/PREREG.md:55–57', date: 'Oct 17 2026',
    text: '"Scoring rule fixed in advance: a case is \'uncaught\' only if BOTH the SHIPPED and the CAPCARD/switch-on config predict \'passes\'. Results and any surprises go in RESULT.md in this folder; the REPORT.md ranking uses them. No rung is marked."'
  },
  {
    id: 'copy-guard', src: 'apps/extension/src/shared/serverCopy.test.ts:5', date: 'Oct 2026',
    text: 'Product copy is guarded by tests. One test fails the build if interface copy contains a dev leak, an em dash or an accusing word: const BANNED = /pnpm|localhost|—|fake|fraud|cheat/i. Every brief carries the copy rules: plain language, no red, never "fake", "fraud" or "cheating", and "Can\'t confirm" instead of an accusation.'
  },
  {
    id: 'claim-rewrite', src: 'build-2026-10-20/FLAGS/SPEC.md:365', date: 'Oct 20 2026',
    text: 'A reviewer agent flagged overclaiming interface copy: "No hidden AI or helper apps are on their screen." overclaims, because browser tabs and phones are not seen. It was replaced with "No AI helper apps found on their computer." A separate review listed claims that are not allowed yet: "100%", "can\'t be fooled" and "independently verified".'
  },
  {
    id: 'design-calls', src: 'Session Handoff/GOALS.md §4, AGENTS.md, cs-verified-call', date: 'Oct 2026',
    text: 'The design rules the agents build to: the interviewer sees one badge in Google Meet, never a red alarm; an unclear result reads "Can\'t confirm", not an accusation; and the product never calls a candidate a cheat or a fraud.'
  }
];
