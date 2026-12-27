# ADR-0001: Use Clean Slice Modular Monolith With Single-Tenant-Ready TenantId Isolation

- **Status:** Accepted
- **Date:** 2026-12-24
- **Risk Tier:** Tier 3 (Greenfield Foundation)

## 1. Context & Problem Statement
Inky Pinky Tech launches as a single-owner personal developer blog, portfolio, and CMS/CRM, but must remain cleanly modular across Publishing, Media, Audience CRM, Discovery, and Analytics—with the option to SaaS-ify into a multi-tenant blog platform later without rewriting queries or schemas.

## 2. Decision Outcome
Adopt a 5-module **Clean Slice Modular Monolith** (2 projects per module: `.PublicApi` + internal module containing `Domain/`, `Features/`, `Infrastructure/`) backed by private SQL Server 2025 schemas and EF Core 10 `TenantIsolation` + `SoftDelete` Named Query Filters. In Release 1, `ITenantContext` resolves to a single configured default `TenantId` (`InkyPinkyTech`).

## 3. Consequences
- **Positive:** Zero microservice tax; strict `NetArchTest` module walls; adding multi-tenant onboarding in Release 2 requires only swapping `ITenantContext` resolution (host/claim lookup) rather than retrofitting 100 queries.
- **Negative & Mitigation:** Adds `TenantId` column and composite indexes on day 1; mitigated by shared `ITenantEntity` interfaces and centralized `IEntityTypeConfiguration<T>` conventions.

## 4. Deterministic Enforcement
`CleanSliceArchitectureTests` (`NetArchTest`) + `NegativeSecuritySuiteTests` (cross-tenant BOLA integration check).