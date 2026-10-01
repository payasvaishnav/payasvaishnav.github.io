"use client";

import { useEffect, useId, useState } from "react";

export default function MermaidDiagram({ source }: { source: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [svg, setSvg] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function render() {
      const { default: mermaid } = await import("mermaid");
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "neutral",
        flowchart: { htmlLabels: false },
      });
      const result = await mermaid.render(`mermaid-${id}`, source);
      if (!cancelled) setSvg(result.svg);
    }

    void render().catch(() => {
      // The original diagram remains readable if rendering is unavailable.
    });
    return () => { cancelled = true; };
  }, [id, source]);

  return (
    <figure className="system-diagram">
      {svg ? (
        <div
          className="system-diagram-svg"
          role="img"
          aria-label="Two local FastAPI instances share Redis quota state and time, and emit process-local metrics and logs."
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <pre><code>{source}</code></pre>
      )}
      <figcaption>Local architecture: both API instances enforce one Redis-backed quota.</figcaption>
    </figure>
  );
}
