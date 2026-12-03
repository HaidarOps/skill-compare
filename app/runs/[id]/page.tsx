import { Suspense } from "react";
import { PageTransition } from "../../ui/page-transition";
import { Results } from "./results";

export default function RunPage() {
  return (
    <PageTransition>
      <Suspense fallback={<main className="container-page flex-1 py-14 text-sm text-muted-fg">Loading…</main>}>
        <Results />
      </Suspense>
    </PageTransition>
  );
}
