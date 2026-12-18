# Veil engineering instructions

Read the [handoff](design/handoff.md) before changing behavior. Start with the first assignment, then consult the core contract and production review for the affected feature. Use the [HTML fixture](design/veil-prototype.html) for interactions, original artwork and copy. Keep design fixtures outside the application entry point. Record new evidence in [implementation status](docs/evidence.md).

Work in small observable slices. Use React Native with TypeScript and Expo development builds. Preserve the checked-in native targets, including VeilUITests. Run the README checks and test every changed screen on a virtual iPhone. Capture success, failure and cancellation when applicable. Record simulator, physical-device and service evidence separately. Keep the native app functional offline wherever the contract permits it.

## Code Review Rules

- Flag any path that removes an original before complete cloud verification, cross-device resource recovery, source-class clearance and explicit OS consent. The feasibility lab accepts only generated fixtures. Keep source removal unavailable.
- Flag fake authentication, store receipts, cloud success or erased-data claims in a customer path. A failed catalogue read cannot establish an empty library. Tie durable actions to the authenticated account, installation and current session.
- Inspect protected staging, keys, logs, backups and interruption handling. New screens must match the approved copy and visual hierarchy, support system text sizing and work on an iPhone simulator. Require evidence for the specific claim being made.
- Surface blockers by file and line, including reproducible symptoms and the handoff requirement. Identify missing hardware, provider or independent-review evidence explicitly.

Codex reviews implementation PRs. Request a fresh review after addressing findings. Shipping sensitive changes also requires the independent security, recovery and release approvals in the handoff.
