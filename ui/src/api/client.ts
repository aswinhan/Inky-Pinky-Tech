import createFetchClient, { type Middleware } from "openapi-fetch";
import createClient from "openapi-react-query";
import type { paths } from "@/api/generated/v1";
import { buildBffLoginUrl } from "@/lib/auth";
import { parseProblemError } from "@/lib/problem-details";

const bffMiddleware: Middleware = {
  onRequest({ request }) {
    // Required anti-forgery header for Duende BFF (Pillar 6)
    request.headers.set("X-CSRF", "1");
    return request;
  },
  async onResponse({ response }) {
    if (response.status === 401 && !window.location.pathname.startsWith("/bff/")) {
      window.location.assign(buildBffLoginUrl());
      throw await parseProblemError(response.clone());
    }
    if (!response.ok) {
      throw await parseProblemError(response.clone());
    }
    return response;
  },
};

export const fetchClient = createFetchClient<paths>({
  baseUrl: typeof window !== "undefined" ? window.location.origin : "/",
  credentials: "same-origin",
  fetch: (request) => globalThis.fetch(request),
});

fetchClient.use(bffMiddleware);

export const $api = createClient(fetchClient);
