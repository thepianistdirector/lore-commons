export interface WorkspaceShellStatus {
  schemaVersion: number;
  offlineOnly: true;
  stage: "skeleton";
}

export const INITIAL_STATUS: WorkspaceShellStatus = {
  schemaVersion: 1,
  offlineOnly: true,
  stage: "skeleton",
};

export function App() {
  return (
    <main aria-labelledby="app-title" style={{ fontFamily: "system-ui, sans-serif", maxWidth: "46rem", margin: "2rem auto", padding: "0 1.25rem", lineHeight: 1.5 }}>
      <header>
        <h1 id="app-title">Lore Commons</h1>
        <p>
          Local-first research workbench skeleton (schema v{INITIAL_STATUS.schemaVersion}, offline-only).
        </p>
      </header>
      <section aria-labelledby="next-steps-title">
        <h2 id="next-steps-title">Workbench status</h2>
        <p>
          This shell establishes the Tauri 2 + React + TypeScript build target for quest LQ-01.
          SQLite persistence, source importers, citation resolution, search, and bundle export
          land in quests LQ-02 through LQ-10.
        </p>
      </section>
    </main>
  );
}
