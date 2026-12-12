"use client";

import { useState } from "react";

export default function Tabs({
  tabs,
}: {
  tabs: { label: string; content: React.ReactNode }[];
}) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div
        className="flex gap-1 border-b mb-4 overflow-x-auto"
        style={{ borderColor: "var(--card-border)" }}
      >
        {tabs.map((t, i) => (
          <button
            key={t.label}
            onClick={() => setActive(i)}
            className="px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px"
            style={
              active === i
                ? { borderColor: "var(--accent)", color: "var(--accent)" }
                : { borderColor: "transparent", color: "var(--text-muted)" }
            }
          >
            {t.label}
          </button>
        ))}
      </div>
      <div>{tabs[active].content}</div>
    </div>
  );
}
