# Orchestration Dispatch Preferences

- When invoking Orca `/orchestration` (`orca orchestration worker-start`) in this workspace, **prioritize `--agent codex`** for implementation, refactoring, and verification worker tasks unless the user explicitly specifies another agent (e.g., `claude`, `antigravity`).
- Only prompt for confirmation or fall back if `codex` is unavailable on the target execution host or the task explicitly targets a different agent.
