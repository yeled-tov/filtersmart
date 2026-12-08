import { useState } from "react";

/**
 * Whether a component is part of the first page of this visit.
 *
 * Public pages arrive as finished HTML (scripts/prerender.mjs renders them with
 * src/entry-server.tsx), and React then takes over that HTML in place. For that
 * to work, the first render in the browser has to produce exactly what the
 * server produced, and the server always renders content in its final, visible
 * state. So entrance animations are skipped on the first page — it is already on
 * screen — and only play on pages reached by navigating inside the site.
 *
 * Read once, at mount: a component keeps the answer it started with.
 */
const initialPath = typeof window !== "undefined" ? window.location.pathname : null;

const onFirstPage = () => initialPath === null || window.location.pathname === initialPath;

/** True on the server and on the page the visit started on. */
export const useSkipEntrance = (): boolean => useState(onFirstPage)[0];
