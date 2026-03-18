# Phase 2 — Transaction Clarification System

This document covers the Phase 2 additions to BookkeepingOS.

---

## What was added

### Logger Fix (Edge Runtime)

**Problem:** Winston uses Node.js built-ins (`fs`, `os`, `stream`) which crash in the Next.js Edge Runtime used by `middleware.js`.

**Solution — Two-layer logger architecture:**

```
services/logger/index.js
  ├── isNodeRuntime() check
  ├── Edge/Browser → makeConsoleLogger() — pure console, no deps
  └── Node.js     → getWinston()        — full Winston, lazy-loaded

services/auth/edge.js   ← Edge-safe JWT ops (jose + Web Crypto only)
services/auth/index.js  ← Node-only JWT + cookie ops
middleware.js           ← imports from auth/edge.js ONLY
```

**Rule:** Any file imported by `middleware.js` must only use Edge-safe APIs.

---

## Transaction Clarification Flow

```
Bookkeeper views transactions
       │
       ▼
Sees unclear charge → clicks "Flag Unclear"
       │
       ▼
Fills in question + optional context
       │
       ▼
POST /transactions/:id/flag
  → Transaction status: CLEAR → UNCLEAR
  → TransactionQuery created (status: PENDING)
  → Client notified (in-app + email)
       │
       ▼
Client logs into portal → /portal/queries
  → Sees pending questions grouped by transaction
  → Types response → clicks Submit
       │
       ▼
POST /portal/queries/:queryId/respond
  → TransactionResponse created
  → Query status: PENDING → ANSWERED
  → Bookkeeper notified
       │
       ▼
Bookkeeper reviews response → clicks "Close"
       │
       ▼
POST /transactions/:id/queries/:queryId/close
  → Query status: ANSWERED → CLOSED
  → If all queries closed: Transaction → RESOLVED
```

---

## New Database Models

```prisma
Transaction {
  id, clientId, date, amount, description
  reference, category, source, status
  CLEAR | UNCLEAR | RESOLVED
  notes, metadata, createdById
}

TransactionQuery {
  id, transactionId, question, context
  createdById, status
  PENDING | ANSWERED | CLOSED
  closedAt
}

TransactionResponse {
  id, queryId, responseText
  respondedById, createdAt
}
```

---

## New API Routes

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET    | `/api/organizations/:orgId/transactions?clientId=` | Staff | List transactions + stats |
| POST   | `/api/organizations/:orgId/transactions` | Admin/Owner | Create transaction |
| GET    | `/api/organizations/:orgId/transactions/:id?clientId=` | Staff | Get transaction detail |
| PATCH  | `/api/organizations/:orgId/transactions/:id` | Admin/Owner | Update transaction |
| DELETE | `/api/organizations/:orgId/transactions/:id?clientId=` | Admin/Owner | Soft delete |
| POST   | `/api/organizations/:orgId/transactions/:id/flag` | Staff | Flag + create query |
| GET    | `/api/organizations/:orgId/transactions/:id/queries?clientId=` | Staff | List queries |
| POST   | `/api/organizations/:orgId/transactions/:id/queries` | Staff | Add follow-up query |
| POST   | `/api/organizations/:orgId/transactions/:id/queries/:queryId/close` | Staff | Close a query |
| GET    | `/api/portal/queries` | Client | Client's pending queries |
| POST   | `/api/portal/queries/:queryId/respond` | Client | Submit response |

---

## New Frontend Pages

| Route | Who | Description |
|-------|-----|-------------|
| `/transactions` | Staff | Transaction list with filter, search, infinite scroll, flag sheet, detail sheet |
| `/portal/queries` | Client | Pending questions with expandable response UI |

---

## RBAC — Transaction Permissions

```
SUPERADMIN  → all transaction permissions
OWNER       → full (create, read, update, delete, flag, query, close)
ADMIN       → full (same as owner)
EMPLOYEE    → read + flag + create queries (assigned clients only)
CLIENT      → read own transactions + read queries + submit responses
```

---

## New File Structure

```
modules/transaction/
  ├── index.js        ← public API
  ├── service.js      ← all business logic
  └── rbac.js         ← extends global RBAC with transaction permissions

app/api/organizations/[orgId]/transactions/
  ├── route.js                                    ← list + create
  ├── [transactionId]/
  │   ├── route.js                                ← get + update + delete
  │   ├── flag/route.js                           ← flag as unclear
  │   └── queries/
  │       ├── route.js                            ← list + create queries
  │       └── [queryId]/close/route.js            ← close a query

app/api/portal/
  ├── queries/route.js                            ← client: list pending
  └── queries/[queryId]/respond/route.js          ← client: submit response

components/modules/transaction/
  └── TransactionComponents.js                    ← all reusable UI pieces

app/(dashboard)/transactions/page.js              ← staff transaction page
app/(portal)/portal/queries/page.js               ← client queries page
```

---

## Future Extension Points

Phase 3 and beyond can plug in without touching existing code:

```js
// QuickBooks import (future)
// app/api/organizations/:orgId/transactions/import/route.js
// POST → body: { source: "QUICKBOOKS", data: [...] }
// → calls createTransaction() in bulk
// → auto-flags known unclear patterns

// AI categorization (future)
// modules/transaction/ai.js
// → analyzeTransaction(tx) → { suggestedCategory, confidence, needsClarification }
// → integrates with flagTransaction() if confidence < threshold

// Stripe webhook (future)
// app/api/webhooks/stripe/route.js
// → receives stripe.charge.created
// → calls createTransaction({ source: "STRIPE", ... })
```
