---
title: "BioinfoFlow"
description: "A local agent workspace for bioinformatics workflows."
tags: ["AI agents", "Bioinformatics", "Workflows"]
github: "https://github.com/lewismessthecode/BioinfoFlow"
demo: "https://bioinfoflow.com/"
order: 1
featuredOrder: 1
image: "/projects/bioinfoflow.webp"
year: "2025–present"
status: "Active"
role: "Creator"
highlights:
  - "Natural-language agent that prepares inputs, submits approved Nextflow or WDL runs, follows logs, and explains results."
  - "Local-first architecture: data and compute stay on the user's own hardware."
  - "Agent runtime with durable sessions, append-only history, and five tools: read, bash, edit, write, ask_user."
  - "Released v0.1.0 and v0.2.0 (July 2026) with a one-line installer and Docker Compose."
media:
  - src: "/projects/bioinfoflow.webp"
    alt: "BioinfoFlow Agent page before a conversation starts"
    kind: image
---

## Problem

Bioinformatics workflows already run in Nextflow or WDL, but the surrounding work is scattered: project files, parameters, execution, logs, and results live in different places. Sending that work to a hosted agent also moves data and compute off the machines the lab already controls.

## Decisions

- Keep the product local-first. Data and runtime infrastructure stay on the user's hardware.
- Give the agent a small tool set (`read`, `bash`, `edit`, `write`, `ask_user`) and drive product operations through the authenticated `bif` CLI instead of mirroring every product action as a model tool.
- Require approval for risky actions. Sessions use ask-before-changes, ask-before-dangerous-actions, or full-access modes.
- Put Nextflow and MiniWDL behind one execution interface, with a persistent scheduler for queueing, resource checks, retries, timeouts, and cleanup.
- Treat SSH as remote inspection and terminals, not as the workflow dispatch backend. Remote commands run in a Bubblewrap sandbox when that host can be verified.

## Architecture

The public architecture is a local-first web app: a Next.js frontend, a FastAPI service with the `bif` CLI, a workflow-engine abstraction over Nextflow and WDL/MiniWDL, a persistent scheduler, and an Agent Harness that owns durable sessions, history, recovery, and bounded tool execution.

```text
browser or bif CLI
  -> FastAPI routes
  -> scheduler dispatch
  -> Nextflow or WDL adapter
  -> logs, events, outputs
  -> SSE / REST / WebSocket back to the UI
```

The harness loop is: command, durable history, context, model, tools, results, then compression and recovery. Canonical history is append-only. A `bash` operation that may have started without a committed result is never silently replayed.

`BIOINFOFLOW_HOME` is the shared root for state, inputs, references, caches, and outputs. Host, backend, workflow runner, and task containers must see the same absolute paths.

## Results

- Shipped a workspace covering projects, dashboard, agent, workflows, runs (logs, DAGs, outputs), images, scheduler, connections, and settings.
- Released v0.1.0 (21 July 2026) and v0.2.0 (28 July 2026), packaged as Docker Compose, with a one-line installer.
- Documented nf-core/rnaseq, WDL, and NVIDIA Parabricks WGS examples. GPU workflows can run on a single consumer GPU such as an RTX 4080 SUPER, depending on the workflow, driver, Docker GPU runtime, and available memory.
- Source is MIT licensed at [github.com/lewismessthecode/BioinfoFlow](https://github.com/lewismessthecode/BioinfoFlow). The product site is [bioinfoflow.com](https://bioinfoflow.com/).

## Next

Replace the current Agent screenshot with a recording of a workflow actually running. A later write-up can cover the agent runtime in more detail: durable sessions, the five-tool surface, and approval gates.
