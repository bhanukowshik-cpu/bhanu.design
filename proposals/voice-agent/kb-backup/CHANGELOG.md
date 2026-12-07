# ElevenLabs agent changes, 6 Dec 2026 (agent_6001…2w6jth, branch Main)

## Knowledge base documents (edited in place)
- 05_Work_Overview: Verified Call added (Founder, Sep 2026–Present); "The Engine" → "Verified Call" in the project list;
  EverTutor Dec 2024 – May 2026; content 104h → 4h; Stressie engagement 12% → 56%, retention 2% → 17.4%; 2026 SwiftUI version.
  Full original: 05_Work_Overview.before-2026-12-06.html
- 01_Identity: title "Founder of Verified Call; product designer who also builds"; building sentence; The Engine-derived
  focus areas replaced (Hiring and Trust, Identity Checks for Remote Hiring, Desktop Apps and Browser Extensions, Interactive WebGL).
- FAQ: The Engine question → "What are you working on right now?" + "What did you learn from building Verified Call?"
- EverTutor Studio: mojibake fixed, sole designer + lead curriculum designer, 104h → 4h, onboarding 40–50h → <2h, 3 tools → 1, ~10 pilots, no "lesson".
- EverTutor Analytics: sole designer; "who is struggling and on which step", live in production.
- Stressie: workplace framing; V1 Austin PD pilot; V2 Amazon/InKind pilot (retention 2% → 17.4%); "The Next Version (2026)".
- Dearly: "designed and built on my own, first idea to live product", handwriting, Framer Motion/Supabase/Vercel, Product Hunt.

## Documents added / removed
- Added: "Verified Call" (../verified-call.md), "EverTutor Live" (../evertutor-live.md).
- Detached: "The Engine" (still in the workspace, not attached to the agent).

## Agent settings
- First message: "Oh hey! I'm Bhanu. Well, the AI version of me. The real me is probably fiddling with a button somewhere. What should I call you?"
- System prompt: rewritten to ElevenLabs' sections (Personality, Environment, Tone, Goal, Guardrails, Tools, Error handling),
  13.7k → 4.3k characters. Text: ../prompt/system-prompt.v2.md. The old one is in the agent's published version history.
- Knowledge base retrieval: Prompt only → Every turn (semantic search).

## Gotcha
Publishing from the Agent page once reverted the knowledge-base attachments (it saved a stale document list).
Publish knowledge-base changes from the Knowledge Base page, and re-check the list after any publish.
