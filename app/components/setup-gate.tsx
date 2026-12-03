import { connection } from "next/server";
import type { ReactNode } from "react";
import { isMock } from "@/lib/claude";
import { configuredProviders } from "@/lib/models";
import { SetupNeeded } from "./setup-needed";

/** Renders its children once a model provider is set up, and the setup steps until then. Checked per request. */
export async function SetupGate({ children }: { children: ReactNode }) {
  await connection();
  if (!configuredProviders().length && !isMock()) return <SetupNeeded />;
  return children;
}
