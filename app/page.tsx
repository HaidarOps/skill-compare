import { Suspense } from "react";
import { SetupGate } from "./components/setup-gate";
import { Home } from "./home";
import { PageTransition } from "./ui/page-transition";

export default function HomePage() {
  return (
    <PageTransition>
      <Suspense>
        <SetupGate>
          <Home />
        </SetupGate>
      </Suspense>
    </PageTransition>
  );
}
