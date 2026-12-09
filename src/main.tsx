import { createRoot, hydrateRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";

const root = document.getElementById("root")!;
const app = (
  <HelmetProvider>
    <App />
  </HelmetProvider>
);

// Public pages arrive as finished HTML; scripts/prerender.mjs marks #root with the
// path it rendered (data-ssr="/filtertube"). React takes that HTML over in place
// instead of drawing it again. Everything else — admin, account, a 404 — is drawn
// in the browser as before. The path check matters because the host can serve one
// page's file at another address (a rewrite): taking over HTML rendered for a
// different page would fail, so that HTML is cleared and the page drawn afresh.
const rendered = root.getAttribute("data-ssr");
const here = window.location.pathname.replace(/\/+$/, "") || "/";
if (rendered === here) {
  hydrateRoot(root, app);
} else {
  if (rendered !== null) root.replaceChildren();
  createRoot(root).render(app);
}
