# ADR-0004: Replace Commercial Duende.BFF With 100% Open-Source YARP + OIDC BFF (MIT & Apache 2.0)

- **Status:** Accepted (Amends ADR-0002 package choice; preserves ADR-0002 Dynamic SEO Injection)
- **Date:** 2026-12-27
- **Risk Tier:** Tier 3 (Authentication, Session & Edge Security)

## 1. Context & Problem Statement
`Duende.BFF` / `Duende.BFF.Yarp` is source-available commercial software requiring a license key in production (free Community Edition below $1M revenue / $3M capital, paid above thresholds or for client redistribution). Inky Pinky Tech also serves as our reusable 10-Pillar Golden Starter reference—requiring a 100% permissive open-source BFF stack with zero license keys or procurement friction.

## 2. Decision Outcome
Implement `InkyPinkyTech.Bff` using exclusively permissive open-source packages:
- `Yarp.ReverseProxy` (MIT) + `Microsoft.Extensions.ServiceDiscovery.Yarp` (MIT) for reverse proxying and Aspire service discovery.
- ASP.NET Core Cookie Authentication + `Microsoft.AspNetCore.Authentication.OpenIdConnect` (MIT) with `__Host-InkyPinkyTech.Bff` (`HttpOnly`, `Secure`, `SameSite=Lax`), PKCE, and a Redis-backed distributed `ITicketStore`.
- `Duende.AccessTokenManagement.OpenIdConnect` v4.x (Apache 2.0) for automatic server-side refresh token rotation (`HttpContext.GetUserAccessTokenAsync()`) and refresh token revocation on logout (`HttpContext.RevokeRefreshTokenAsync()`).
- Audited BFF management endpoints (`/bff/login`, `/bff/logout`, `/bff/user`), `X-CSRF: 1` anti-forgery middleware, `sid`-verified logout CSRF protection, `Url.IsLocalUrl` open-redirect validation, and YARP transforms that strip browser `Cookie` headers and attach refreshed `Bearer` tokens upstream.

## 3. Consequences
- **Positive:** 100% MIT + Apache 2.0 compliance across personal, SaaS, and enterprise client deployments; zero changes required in the React 19 frontend (`ui/src/api/client.ts` & `ui/src/lib/auth.ts`); full control over dynamic SEO `<head>` injection and split asset caching.
- **Negative & Mitigation:** Roughly ~120 lines of in-repo BFF middleware/endpoints to maintain instead of a turnkey commercial package. Mitigated via mandatory unit and `Aspire.Hosting.Testing` security tests covering CSRF rejection, cookie stripping, open-redirect blocking, `sid` logout validation, and token refresh.

## 4. Deterministic Enforcement
- `BffSecurityTests` verifying `403`/rejection when `X-CSRF: 1` is missing on `/api/*` and `/bff/user`, open-redirect rejection on `/bff/login?returnUrl=https://evil.test`, `sid` mismatch rejection on `/bff/logout`, and `Cookie` header stripping on YARP upstream requests.