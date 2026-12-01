/**
 * Renders the current year inside a cache scope so it can be used
 * during prerendering under Cache Components.
 */
export async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
