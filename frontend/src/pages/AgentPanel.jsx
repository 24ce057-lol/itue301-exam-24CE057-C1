export default function AgentPanel() {
  return (
    <main className="container">
      <p className="eyebrow">SWIFTPARCEL OPERATIONS</p>
      <h1>Agent panel</h1>
      <p className="muted subtitle">
        A dedicated space for the people behind every delivery.
      </p>
      <section className="panel agent-placeholder">
        <span className="empty-icon">↗</span>
        <h2>Parcel status updates</h2>
        <p className="muted">Parcel status update tools will appear here.</p>
        <p className="agent-note">
          This panel is reserved for authenticated agents.
        </p>
      </section>
    </main>
  );
}
