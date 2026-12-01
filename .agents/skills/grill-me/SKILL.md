---
name: grill-me
description: Interview the user relentlessly about a plan or design until reaching shared understanding, resolving each branch of the decision tree. Use when user wants to stress-test a plan, get grilled on their design, or mentions "grill me".
metadata:
  category: "general"
  invocation: "model"
  origin: "external"
  source: "https://github.com/mattpocock/skills/tree/main/skills/productivity/grill-me"
  source_repo: "mattpocock/skills"
  source_path: "skills/productivity/grill-me"
  source_sha: "4ae2317ddb22b046e26455e4f9c9b3aaaf62212d"
  license: "MIT"
---

Interview me relentlessly about every aspect of this plan until we reach a shared understanding. Walk down each branch of the design tree, resolving dependencies between decisions one-by-one. For each question, provide your recommended answer.

Ask the questions one at a time, always with the AskUserQuestion tool — never as plain text. Put your recommended answer first with "(Recommended)" in its label, give each option a short description of its trade-off, and make each question self-contained (briefly state the relevant finding, since the dialog may hide earlier text). Use `preview` for code, timelines or UI mockups when comparing concrete alternatives.

If a question can be answered by exploring the codebase, explore the codebase instead.
