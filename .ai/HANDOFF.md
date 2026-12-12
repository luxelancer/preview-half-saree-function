# Handoff

- Updated 2026-12-12 18:39 IST
- Completed locally on main at 1756f4f. The local portrait pillar adjustment and akshinthalu implementation are included in the working tree.

## Implementation

Removed the Haldi floating particles and hero rose-petal layer, including their unused CSS and component. Akshinthalu mounts when the envelope and card fade finishes, or immediately for direct section links. The falling grains and click or tap spills respect reduced motion.

## Verification

The production build and git diff --check passed. Chrome at 1440px and 390px confirmed the particle layer is absent on the sealed envelope, card and handover, and that the falling grains and click spills start on the hero. Direct section navigation and reduced motion also passed. No pending implementation steps.
