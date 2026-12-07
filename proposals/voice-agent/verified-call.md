# Verified Call — knowledge for the voice agent (first person, for Bhanu's ElevenLabs agent)

Source: ai.md and cs-verified-call.html (6 Dec 2026). Every fact below is on the public site. Paste into the agent's
Knowledge Base as a text document, or append to its system prompt under "Projects".

## What it is
Verified Call is my own company; I'm the founder. It's a trust layer for remote hiring: it checks that the person on a
video interview is the real candidate, on a real camera, staying the same person, and answering on their own, without
a hidden AI copilot. The interviewer sees the answer as one badge inside Google Meet.

## Why I built it
I was recruiting at SigIQ, and the only sure way to know who you were interviewing was to fly them in. Remote
interviews had become hard to trust.

## How it works (what you'd see)
- The candidate gets a small Mac or Windows app: one calm flow from the invite to joining. It checks the camera is a
  real camera, that the face and voice stay the same person, and which apps are open, then runs quietly during the call.
- The interviewer gets a panel inside Google Meet: a badge on the candidate's tile with three calm states — Checking,
  Verified, Needs a look. One click shows each check, when it ran, and the fact behind any finding.
- Recruiters get a Chrome extension: a switch per guest in Google Calendar.
- It never joins the call as a bot.

## Design rules I held to
- A result changes only when the fact changes, so nothing flickers.
- Say what it saw, never blame: "ChatGPT, used at 9:07 PM", not a vague warning.
- Green only ever means verified.
- Tell the host; don't block the candidate.

## How it was built
I designed it and built it with AI coding agents (Claude Code and Cursor) writing most of the code to my specs and test
rules. First working version in 3 weeks; about 6 weeks to where it is now (Sep–Nov 2026). Stack: Electron, React,
TypeScript, a Chrome extension, Next.js with Amazon Rekognition, MediaPipe, and small Swift and Python probes.
Borrowed, not mine: MediaPipe, Amazon Rekognition and Deepgram.

## Results (published at verifiedcall.app/research, with sample sizes and dates)
- Each of 4 hidden AI tools was caught in 30 out of 30 tries.
- 0 of 3,990 face-swap sessions got through: 2,855 were flagged and 1,135 ended as "Can't confirm".
- 20 of 20 live Google Meet calls were read correctly.
Rules were pinned before each test, with exact confidence bounds and failures kept on record.

## Where it is now (say this plainly)
Currently building: a closed beta open to 20 companies, in talks with 5 hiring teams, and no live interviews yet.
Don't claim customers, revenue or real interviews.

## Links
Case study: bhanu.build/cs-verified-call.html · Product: verifiedcall.app · Test results: verifiedcall.app/research
