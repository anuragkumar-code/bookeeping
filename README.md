# BookkeepingOS 📚

> **The Operating System for Bookkeeping Agencies** — Phase 1: Client Document & Request Platform

A production-ready, multi-tenant SaaS foundation for bookkeeping firms to manage clients, request monthly documents, and streamline their operations.

---

## 🏗️ Architecture

```
bookkeeping-os/
│
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Public: login, signup, invite
│   ├── (dashboard)/              # Firm staff dashboard
│   ├── (portal)/                 # Client self-service portal
│   ├── (superadmin)/             # Platform administration
│   └── api/                      # API routes (modular, RESTful)
│       ├── auth/                 # Login, signup, logout, me
│       ├── organizations/        # Org, clients, documents, checklists, team
│       ├── portal/               # Client portal endpoints
│       ├── superadmin/           # Platform management
│       ├── invites/              # Invite acceptance
│       └── notifications/        # In-app notifications
│
├── components/
│   ├── layout/                   # Sidebar, TopBar
│   ├── ui/                       # Button, Input, Badge, Card, Sheet, etc.
│   └── modules/auth/             # AuthContext, useAuth
│
├── services/                     # Pure backend services (no Next.js deps)
│   ├── auth/                     # JWT, session management
│   ├── db/                       # Prisma singleton
│   ├── email/                    # Email (console/SMTP/SendGrid)
│   ├── logger/                   # Winston logger
│   ├── notification/             # In-app + email notifications
│   ├── rbac/                     # Role-based access control
│   ├── storage/                  # Local / S3 file storage
│   └── audit/                    # Audit log recording
│
├── lib/
│   ├── middleware/auth.js         # withAuth, withSuperAdmin, withOrgAccess
│   ├── hooks/                    # React hooks (useClients, useDocuments, etc.)
│   └── shared/
│       ├── constants/            # Roles, statuses, file types
│       └── utils/                # Date, file, string helpers + API helpers
│
├── prisma/
│   ├── schema.prisma             # Full database schema
│   └── seed.js                   # Seed data for all roles
│
└── middleware.js                 # Next.js edge middleware (auth + redirects)
```

---

## 🔐 Roles & Permissions

| Role        | Access Level                                               |
|-------------|-----------------------------------------------------------|
| SUPERADMIN  | Full platform access — manage all orgs and users          |
| OWNER       | Full org control — team, clients, settings, documents     |
| ADMIN       | Manage team + clients, approve/reject documents           |
| EMPLOYEE    | View and manage only assigned clients                     |
| CLIENT      | Upload own documents, view own checklists via portal      |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit: DATABASE_URL, JWT_SECRET

# 3. Database setup
npm run db:push         # Push schema (dev)
npm run db:seed         # Seed demo data

# 4. Run dev server
npm run dev             # → http://localhost:3000
```

### Production

```bash
npm run db:migrate:prod   # Run migrations
npm run build
npm start
```

---

## 🔑 Demo Credentials

| Role        | Email                               | Password         |
|-------------|-------------------------------------|------------------|
| SuperAdmin  | superadmin@bookkeepingos.com        | SuperAdmin@123   |
| Owner       | owner@demobookkeeping.com           | Owner@123        |
| Admin       | admin@demobookkeeping.com           | Admin@123        |
| Employee    | carol@demobookkeeping.com           | Employee@123     |
| Client      | john@acmecorp.com                   | Client@123       |

---

## 📡 API Reference

### Auth
| Method | Endpoint         | Description          |
|--------|------------------|----------------------|
| POST   | /api/auth/login  | Login                |
| POST   | /api/auth/signup | Register + create org|
| POST   | /api/auth/logout | Logout               |
| GET    | /api/auth/me     | Current user         |

### Organizations
| Method | Endpoint                                    | Description          |
|--------|---------------------------------------------|----------------------|
| GET    | /api/organizations/:orgId                   | Get org              |
| PATCH  | /api/organizations/:orgId                   | Update org           |
| GET    | /api/organizations/:orgId/clients           | List clients         |
| POST   | /api/organizations/:orgId/clients           | Create client        |
| GET    | /api/organizations/:orgId/clients/:id       | Get client           |
| PATCH  | /api/organizations/:orgId/clients/:id       | Update client        |
| DELETE | /api/organizations/:orgId/clients/:id       | Delete client        |

### Documents & Checklists
| Method | Endpoint                                                      | Description       |
|--------|---------------------------------------------------------------|-------------------|
| GET    | /api/organizations/:orgId/clients/:id/checklists              | List checklists   |
| POST   | /api/organizations/:orgId/clients/:id/checklists              | Create checklist  |
| GET    | /api/organizations/:orgId/clients/:id/documents               | List documents    |
| POST   | /api/organizations/:orgId/clients/:id/documents               | Upload document   |
| PATCH  | /api/organizations/:orgId/clients/:id/documents/:docId        | Approve/reject    |
| DELETE | /api/organizations/:orgId/clients/:id/documents/:docId        | Delete document   |
| POST   | /api/organizations/:orgId/clients/:id/checklists/:id/remind   | Send reminders    |

### Team
| Method | Endpoint                                   | Description       |
|--------|--------------------------------------------|-------------------|
| GET    | /api/organizations/:orgId/team             | List members      |
| POST   | /api/organizations/:orgId/team             | Invite member     |

### SuperAdmin
| Method | Endpoint                           | Description           |
|--------|------------------------------------|------------------------|
| GET    | /api/superadmin?endpoint=overview  | Platform stats         |
| GET    | /api/superadmin?endpoint=orgs      | All organizations      |
| GET    | /api/superadmin?endpoint=users     | All users              |
| PATCH  | /api/superadmin/orgs/:orgId        | Toggle org active      |
| PATCH  | /api/superadmin/users/:userId      | Suspend/activate user  |

### Client Portal
| Method | Endpoint                                 | Description           |
|--------|------------------------------------------|-----------------------|
| GET    | /api/portal/me                           | Client context        |
| GET    | /api/portal/checklists?clientId=xxx      | Client's checklists   |
| POST   | /api/portal/upload?clientId=xx&orgId=yy  | Upload a document     |

---

## 🗄️ Database Schema

Key models and relationships:

```
Organization
  └── OrganizationMember (User ↔ Org, with role)
  └── Client
        └── ClientUser (User ↔ Client)
        └── Checklist
              └── ChecklistItem
                    └── DocumentRequest (tracks status)
                          └── Document (uploaded file)
  └── Invite
  └── AuditLog
  └── Notification
```

---

## 🔧 Configuration

### File Storage

```env
# Local (development)
STORAGE_PROVIDER=local
STORAGE_LOCAL_PATH=./uploads

# S3 (production)
STORAGE_PROVIDER=s3
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
AWS_S3_BUCKET=...
```

### Email

```env
# Development (logs to console)
EMAIL_PROVIDER=console

# SMTP
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...

# SendGrid
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=...
```

---

## 🔌 Extending the Platform

### Adding a new module (e.g., Phase 2: Transactions)

1. Add Prisma models to `prisma/schema.prisma`
2. Create service in `services/transaction/`
3. Add API routes in `app/api/organizations/[orgId]/transactions/`
4. Add navigation item in `components/layout/Sidebar.js`
5. Create page in `app/(dashboard)/transactions/`
6. Add permissions to `services/rbac/index.js`

### Adding a new RBAC permission

```js
// services/rbac/index.js
const PERMISSIONS = {
  // ... existing
  TRANSACTION_READ:   "transaction:read",
  TRANSACTION_CREATE: "transaction:create",
};

ROLE_PERMISSIONS.ADMIN.push(PERMISSIONS.TRANSACTION_CREATE);
ROLE_PERMISSIONS.EMPLOYEE.push(PERMISSIONS.TRANSACTION_READ);
```

### Adding a new email template

```js
// services/email/index.js
function myTemplate({ name, url }) {
  return {
    subject: "Subject here",
    html: `<p>Hi ${name} ...</p>`,
    text: `Hi ${name} ...`,
  };
}

async function sendMyEmail({ to, name, url }) {
  return send({ to, ...myTemplate({ name, url }) });
}
module.exports.sendMyEmail = sendMyEmail;
```

---

## 🗺️ Roadmap

### Phase 1 (Current) — Client Document & Request System ✅
- Multi-tenant organizations
- RBAC with 6 roles including SuperAdmin
- Client management
- Monthly document checklists
- File upload (local + S3)
- Client self-service portal
- Email notifications and reminders
- Audit logging

### Phase 2 — Transaction Clarification System
- Bank transaction import
- Categorization workflow
- Client Q&A per transaction
- Approval workflow

### Phase 3 — Bookkeeping Operations Dashboard
- P&L and balance sheet views
- Work queue management
- Billing and invoicing
- Analytics and reporting

---

## 📦 Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Framework | Next.js 14 (App Router, JS only)  |
| Database  | PostgreSQL + Prisma ORM           |
| Auth      | JWT + HTTP-only cookies (jose)    |
| Styling   | Tailwind CSS                      |
| Logging   | Winston + daily-rotate-file       |
| Storage   | Local filesystem / AWS S3         |
| Email     | Console (dev) / SMTP / SendGrid   |
| Validation| Zod                               |

---

## 📄 License

MIT — Free to use, modify, and distribute.
