import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "@/test/server";

// Bridge jsdom's cross-realm AbortSignal before openapi-fetch constructs Request
const NativeRequest = globalThis.Request;

globalThis.Request = class PatchedRequest extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    if (init && "signal" in init) {
      const { signal: _signal, ...rest } = init;
      super(input, rest);
    } else {
      super(input, init);
    }
  }
};

beforeAll(() => {
  // jsdom does not implement scrollTo (used by TanStack Router scroll restoration)
  window.scrollTo = () => undefined;

  server.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  server.resetHandlers();
  cleanup();
});

afterAll(() => {
  server.close();
  globalThis.Request = NativeRequest;
});
