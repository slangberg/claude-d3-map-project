// Nested layouts must not render <html>/<body>; the root layout already does.
// This wrapper gives the embed its bare, full-viewport look instead. Embeds are
// always dark, whatever theme the visitor picked in the app.
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return <div className="dark fixed inset-0 overflow-hidden bg-canvas text-foreground">{children}</div>;
}
