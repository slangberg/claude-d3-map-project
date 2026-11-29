// Nested layouts must not render <html>/<body>; the root layout already does.
// This wrapper gives the embed its bare, full-viewport look instead.
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#111" }}>
      {children}
    </div>
  );
}
