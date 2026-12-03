import { ViewTransition, type ReactNode } from "react";

// Page transition. Links tag their navigation as `nav-forward` or `nav-back`; the CSS in
// globals.css runs the old page out fast (150ms) and uncovers the new page in stepped bands
// (studio curtain, simplified) with a 24px directional slide. Untyped navigations don't animate.
const types = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={types} exit={types} default="none">
      {children}
    </ViewTransition>
  );
}
