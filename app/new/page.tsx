import { Suspense } from "react";
import { SetupGate } from "../components/setup-gate";
import { PageTransition } from "../ui/page-transition";
import { NewComparison } from "./new-comparison";

export default function NewPage() {
  return (
    <PageTransition>
      <Suspense fallback={<main className="container-page flex-1 py-14 text-sm text-muted-fg">Loading…</main>}>
        <SetupGate>
          <NewComparison />
        </SetupGate>
      </Suspense>
    </PageTransition>
  );
}
