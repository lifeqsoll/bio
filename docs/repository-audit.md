# Portfolio project source audit

Source checkouts were cloned read-only on 2026-12-03 from the public repositories below. Facts are based on each default-branch checkout at the recorded commit; project status can change.

| Project | Source revision |
| --- | --- |
| SysSpectogram | 9684c417d4d5c479ea0f8fda15e15232d9e6cb95 |
| PENTAGRA | 8bc21a6ad818bee8d3b0a3d421e7cb2aea64ed7a |
| Gavel AI | 3592f522fd9a7d4d5a834d2a270ad1e4e16c0bd |
| RustCraft-PSP | 887dec61ff30afabc86e1f92986b27c0382bdc88 |

## SysSpectogram

The README identifies v1.6.0 as a self-hosted Linux VPS/host guard, not a full SIEM. Python is the canonical CSV collector and host-ML source: one-second rates form a default 60-second window; a CNN consumes a heatmap tensor while Isolation Forest scores tabular statistics. The documented fused score is 0.6 × CNN probability + 0.4 × Isolation Forest score when usable model artifacts/runtime exist. ONNX is preferred for the host runtime, but missing artifacts leave a metrics-only path; host ML remains optional/experimental.

The Rust agent supplies named host telemetry, process/file-integrity signals and optional eBPF/procfs features. Its metrics shadow path compares with Python and does not replace the Python ML input. Optional agent ONNX scoring requires an optional build feature/model and contributes an alert extra.

The separate Rust guard-core binary exposes metrics and bounded parsing helpers and can serve rule/risk requests over a Unix socket. Python still owns response/ban policy, Telegram and host-loop orchestration. The Control Center is a Tauri 2 + Rust core and Svelte 5/TypeScript desktop app; it reads selected SQLite/JSONL data and invokes fixed CLI/helper operations. The distinct Fleet Center is another Tauri/Svelte admin app using SSH pairing and device tokens to manage remote hosts, groups, profiles, relationships and incidents. Neither desktop app is a browser module that can be embedded as-is.

Portfolio rule: describe these boundaries accurately; label browser telemetry as synthetic; keep all simulation local. Do not simulate external scans, enforcement, live host data or ONNX inference.

## PENTAGRA

The repository describes an active Go local-first authorized infrastructure audit workspace. It has a Cobra CLI, Bubble Tea terminal workflow, scope/profile and module registries, bounded scheduler/orchestrator, structured adapters, report normalization, SQLite persistence and an embedded browser dashboard. Its existing system can run external audit tools against explicitly authorized scope, so the portfolio application must not reuse those execution paths.

The dashboard reads saved local SQLite reports and does not start a scan. It presents assets, services, findings, evidence, relationships, scan history, comparisons and research notes; Sigma.js is used for the knowledge graph. Reports preserve provenance and confidence rather than treating every observation as a verified vulnerability. The browser portfolio demo will use deterministic prepared synthetic objects only, with no scan controls, external targets, process execution or network activity.

## Gavel AI

The README calls Gavel an Apache-2.0 open-source prototype that looks for signs of image generation and requires manual verification. Its Python pipeline combines a learned global L0 detector (frozen CLIP ViT-L/14 with a linear probe) with local symbolic layers. The learned path depends on Python packages/weights and is not run in the browser portfolio.

The pipeline layers are: anatomy (MediaPipe face/pose/hands maps with 2D hand warnings), artifacts (flat-region residual kurtosis as a soft cue), geometry (LSD/Hough line analysis and RANSAC perspective, voting only for critical evidence), and physics/light (classical shadow cues, no fusion vote). Fusion A combines the global decision and hard-layer signals, with a clean face-free hand veto for a known global false positive and a rule that soft artifact cues cannot overturn a global real decision. Stages may be skipped with reasons. Outputs may be possible generation signal, no signal, or inconclusive; they are not definitive authenticity judgments.

Portfolio rule: show only clearly labeled prepared cases/results and evidence JSON. No browser inference and no fabricated live analysis.

## RustCraft-PSP

The current STATUS and workspace describe bootstrap and platform qualification with partial portable core work, not a playable Minecraft 1.5.2 port. The Cargo workspace separates no_std game-core primitives, platform API, PSP backend and a desktop/headless deterministic runner.

Current evidence covers bounded input/tick scheduling, coordinate/section/region primitives, block-state storage, ray/AABB math, generational chunk/section storage, a bounded generation queue, opaque section mesh fixtures, player camera/input and synthetic PSP rendering/audio diagnostics. A four-chunk interactive PSP profile is explicitly a hardware exercise, not a Minecraft world. Procedural terrain, a complete world, most historical player/gameplay systems, survival/creative/crafting/entities/redstone, persistence and full compatibility remain incomplete; physical PSP-3000 validation is still pending.

Portfolio rule: present the browser scene as a concept illustration. Visually separate implemented foundations, in-progress work and roadmap goals. Do not imply there is a playable PSP build or Minecraft world.
