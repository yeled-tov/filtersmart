import { Writable } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient } from "@tanstack/react-query";
import { AppRoutes, AppShell } from "./App";

/**
 * Renders one page of the site to HTML, at build time.
 *
 * scripts/prerender.mjs calls this for every public route and writes the result
 * into that route's index.html, so a visitor sees the page as soon as the HTML
 * arrives instead of after the JavaScript has downloaded and run. In the browser
 * src/main.tsx then takes over this HTML in place (hydrateRoot) — which only works
 * if the tree here is the same as there, hence AppShell and AppRoutes are shared.
 *
 * It waits for every lazily loaded page and block (onAllReady), so the HTML is
 * complete. Nothing here fetches data: hooks render their fallback data, exactly
 * as the browser's first render does.
 */
export function render(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // Collect bytes and decode once at the end: React writes from a reused buffer,
    // and decoding chunk by chunk splits Hebrew letters at the chunk edges.
    const chunks: Buffer[] = [];
    let failed: unknown = null;
    const sink = new Writable({
      write(chunk, _encoding, done) {
        chunks.push(Buffer.from(chunk));
        done();
      },
    });
    // React 18's Node stream writes a whole 2KB buffer when a multi-byte letter does
    // not fit at its end, padding the gap with zero bytes; the letter itself starts
    // the next buffer. Hebrew text hits this every few kilobytes. A zero byte never
    // belongs in HTML, so dropping them restores the exact text.
    const finish = () => Buffer.concat(chunks).toString("utf8").split("\u0000").join("");
    sink.on("finish", () => (failed ? reject(failed) : resolve(finish())));

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const stream = renderToPipeableStream(
      <HelmetProvider context={{}}>
        <AppShell queryClient={queryClient}>
          <StaticRouter location={url}>
            <AppRoutes />
          </StaticRouter>
        </AppShell>
      </HelmetProvider>,
      {
        onAllReady() {
          stream.pipe(sink);
        },
        onShellError: reject,
        // An error inside a Suspense boundary would otherwise be swallowed and the
        // boundary shipped as its spinner. Fail the page instead; the prerenderer
        // then keeps the old, client-rendered HTML for it.
        onError(error) {
          failed = error;
        },
      },
    );
    setTimeout(() => {
      stream.abort();
      reject(new Error(`render timed out for ${url}`));
    }, 15000);
  });
}
