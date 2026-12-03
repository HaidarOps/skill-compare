"use client";

import { useEffect, useState } from "react";

/** Shows a badge when the server runs with MOCK=1 and returns fake responses. */
export function MockBadge() {
  const [mock, setMock] = useState(false);
  useEffect(() => {
    fetch("/api/skills")
      .then((r) => r.json())
      .then((j: { mock: boolean }) => setMock(j.mock))
      .catch(() => {});
  }, []);
  if (!mock) return null;
  return (
    <span title="MOCK MODE: responses are fake, no API calls" className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-warn-soft px-2.5 py-1 text-xs font-medium text-warn">
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warn" />
      <span className="truncate">
        <span className="sm:hidden">Mock mode</span>
        <span className="hidden sm:inline">MOCK MODE: responses are fake, no API calls</span>
      </span>
    </span>
  );
}
