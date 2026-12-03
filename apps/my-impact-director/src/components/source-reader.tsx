"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
export default function SourceReader({
  url,
  initialPage = 1,
}: {
  url: string;
  initialPage?: number;
}) {
  const [doc, setDoc] = useState<PDFDocumentProxy>(),
    [page, setPage] = useState(initialPage),
    [error, setError] = useState(""),
    [zoom, setZoom] = useState(1),
    [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = box.current!;
    const o = new ResizeObserver(() => setWidth(el.clientWidth));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    let active = true;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    async function load() {
      try {
        const pdf = await import("pdfjs-dist");
        if (!active) return;
        pdf.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        task = pdf.getDocument({
          url,
          isEvalSupported: false,
          enableXfa: false,
        });
        const loaded = await task.promise;
        if (active) {
          setPage(Math.min(Math.max(1, initialPage), loaded.numPages));
          setDoc(loaded);
        }
      } catch {
        if (active)
          setError(
            "The reader could not open this PDF. Use Download original to open it on your device.",
          );
      }
    }
    void load();
    return () => {
      active = false;
      void task?.destroy();
    };
  }, [url, initialPage]);
  useEffect(() => {
    if (!doc || !width) return;
    let active = true,
      task: RenderTask | undefined;
    async function render() {
      try {
        const p = await doc!.getPage(page);
        if (!active || !canvas.current) return;
        const base = p.getViewport({ scale: 1 });
        const cssWidth = width * zoom;
        const scale = Math.min(
          (cssWidth / base.width) * Math.min(devicePixelRatio, 2),
          3200 / Math.max(base.width, base.height),
        );
        const v = p.getViewport({ scale });
        const el = canvas.current;
        el.width = Math.ceil(v.width);
        el.height = Math.ceil(v.height);
        el.style.width = cssWidth + "px";
        task = p.render({ canvas: el, viewport: v });
        await task.promise;
      } catch {
        if (active)
          setError(
            "This page could not be displayed. Open the original download.",
          );
      }
    }
    void render();
    return () => {
      active = false;
      task?.cancel();
    };
  }, [doc, page, width, zoom]);
  return (
    <div className="lib-reader">
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <div className="lib-source">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span role="status">
              {doc ? `Page ${page} of ${doc.numPages}` : "Loading PDF…"}
            </span>
            <button
              disabled={!doc || page >= doc.numPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
            <button onClick={() => setZoom(zoom === 1 ? 1.5 : 1)}>
              {zoom === 1 ? "Zoom in" : "Fit width"}
            </button>
          </div>
        </>
      )}
      <div ref={box} className="lib-canvas">
        <canvas ref={canvas} aria-label={"Original PDF page " + page} />
      </div>
    </div>
  );
}
