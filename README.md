# Trace tooltip near the clipped PCB edge

[Upstream baseline](https://github.com/tscircuit/pcb-viewer/commit/653feab38e7b24b8ccbb834dd37aedf8558beade) · [Patch](https://github.com/ZiJW/pcb-viewer/commit/78c2b041a93809330036e0f3cf9f8a88cf04e216)

The files here support review of the linked change. The reproduction uses the project's own fixtures and local test data. This evidence branch is separate from the proposed source changes. OpenAI Codex implemented and tested the patch and prepared this comparison.

| Before | After |
|---|---|
| ![Before](evidence/before-corner.png) | ![After](evidence/after-corner.png) |

The lower trace is under the pointer at (792, 592) in an 800 × 600 viewport. Previously the tooltip began at (804, 604) outside the viewport. It now ends at (780, 580). The original trace still reports 26.140 mm, TRACE_N, and a 2.351 mm phase lag.

[All 12 before and after cases](evidence/verified-probes.log) · [Pixel comparison](evidence/verified-pixels.log) · [Narrow viewer](evidence/after-narrow.png)

## Reproduce locally

The checked-in test runs with the project's own browser setup. For the extra captures, start in a new directory containing this `evidence/` folder and use a POSIX shell. I used macOS, Bun 1.4.2, Playwright 1.63.0 and the pinned Chromium 153. The renderer needs the native sharp dependency. No external board is required.

```sh
git clone https://github.com/tscircuit/pcb-viewer.git baseline
git -C baseline switch --detach 653feab38e7b24b8ccbb834dd37aedf8558beade
git clone https://github.com/ZiJW/pcb-viewer.git pcb-viewer
git -C pcb-viewer switch --detach 78c2b041a93809330036e0f3cf9f8a88cf04e216
(cd pcb-viewer && bun install --frozen-lockfile && bunx playwright install chromium)
ln -s ../pcb-viewer/node_modules baseline/node_modules
ln -s ../pcb-viewer/node_modules evidence/node_modules
(cd pcb-viewer && bun test tests/differential-pair-phase-skew.test.tsx)
(cd baseline && SNAPSHOT=before bun ../evidence/viewer-probe.tsx > ../evidence/probe-original.log)
(cd pcb-viewer && SNAPSHOT=after bun ../evidence/viewer-probe.tsx > ../evidence/probe-fixed.log)
python3 evidence/verify-probes.py
node evidence/verify-pixels.cjs
```

The probe serves the test fixture on loopback. It covers hover, touch, zoom, pan, pointer exit and a 240 px viewport with an unbroken trace name. Rendering can differ with fonts and browser versions. The original and patched center, top and left images match exactly in this run. This change does not try to scroll a tooltip taller than the entire canvas.
