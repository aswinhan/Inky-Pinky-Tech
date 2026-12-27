import { setupServer } from "msw/node";

/**
 * MSW v2 server restricted strictly to Vitest (Pillar 7).
 * Unhandled requests fail immediately to prevent silent mock drift.
 */
export const server = setupServer();
