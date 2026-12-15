# DpNEx Corporate Admin Portal

The portal a corporate customer's staff use to book and track shipments, approve requests, manage their users and roles, and see their bills and reports.

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · shadcn/ui · Zustand · TanStack Query · Axios

## Getting started

```bash
cp .env.example .env.local   # then set NEXT_PUBLIC_API_BASE_URL
npm install
npm run dev                  # http://localhost:3000
```

Sign in with a real corporate account on the API in `NEXT_PUBLIC_API_BASE_URL`. There is no mock login.

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`. The check every change must pass:

```bash
npm run lint && npm run typecheck && npm run build
```

## How it talks to the API

- **Base URL:** `NEXT_PUBLIC_API_BASE_URL` (e.g. `https://api.dpnex.com/api/v1`). The build fails if it is missing. Services pass paths only (`/corporate/users`).
- **Two clients** in `src/shared/api/`: `publicApiClient` (no token: `/login`, `/meta`, password reset) and `privateApiClient` (everything else).
- **Headers:** `privateApiClient` adds `Authorization: Bearer <token>` and `X-Corporate-Code: <code>` to every call. The API refuses every `/corporate/*` call without the corporate code.
- **Session:** the token and the active corporate code live in `useAuthStore` (`src/shared/auth/auth-store.ts`, saved in localStorage) and are mirrored into two cookies so `src/proxy.ts` can send signed-out visitors to `/login` before the page loads. A 401 signs the user out.
- **Errors:** every failed call becomes an `ApiError`; non-validation errors show a toast. 422 field errors are mapped onto the form.
- **Enums** (statuses, types, labels) come from `GET /meta` → `data.controls`.
- **API contract:** the Postman collections. Before building a screen, check each endpoint it uses against them (method, path, fields, permission); see [phases/README.md](phases/README.md).

## Folder layout

Colocation first: a feature's files live inside its own route folder; only code two or more routes use goes in `src/shared/`.

```
src/
├── proxy.ts                     Route gate (cookie present → in, else /login)
├── app/
│   ├── (auth)/                  login, forgot-password, change-password, email-verification
│   └── (protected)/
│       ├── _components/         Shell: sidebar, header, user menu, credit widget
│       ├── dashboard/  rate-track/  users/  roles/  profile/  account/
│       ├── consignments/
│       │   ├── request/         Menu "Requests": consignment requests (list, create, edit, detail tabs, bulk upload, labels)
│       │   └── admin/           Menu "Shipments": consignments (list, detail tabs, billing)
│       ├── pickup-requests/  approval-requests/  support-tickets/  notifications/
│       ├── billing/             invoices/, accounts/
│       └── reports/             consignments, customers, requests, billing, outstanding, summary
└── shared/
    ├── api/                     HTTP clients, errors, shared services (auth, meta, lookups, files…)
    ├── auth/                    Store, guard, permissions, session cookies
    ├── components/              ui/ (shadcn primitives), toast, filters, page header…
    ├── config/                  env.ts, nav-constant.ts (menu), navigation.ts
    ├── hooks/  lib/  providers/  billing/
```

Inside a feature folder: `page.tsx`, `_components/`, `_hooks/`, `services/`, `types.ts`, and where needed `schema.ts`, `mappers.ts`, `permissions.ts`. The `_` prefix keeps a folder out of routing.

**Placement rule:** a folder owns what only it uses. The moment two routes need it, it moves up to the nearest common parent.

## Navigation and permissions

The sidebar (desktop rail, collapsed tooltips and mobile drawer) is built from `src/shared/config/nav-constant.ts`:

```ts
{ title: "Users", href: "/users", icon: Users,
  anyPermission: ["corporate_view_any_user", "view_user"] }
```

- `permission` — the user must hold this one.
- `anyPermission` — holding any one is enough.
- Neither — visible to every signed-in user.
- A parent whose children are all hidden disappears too.

Permission names are exactly as `GET /me` returns them. Pages also check with `RequirePermission`, so hiding a link is never the only guard.

## Tables

`src/shared/components/ui/table.tsx` scrolls wide tables inside their own box. Pin the column that identifies the row on the left and the Actions column on the right, so the user always sees which row they act on:

```tsx
<TableHead sticky="left">Tracking ID</TableHead>   <TableCell sticky="left">…</TableCell>
<TableHead sticky="right">Action</TableHead>       <TableCell sticky="right">…</TableCell>
```

## Layout system

| Component | Responsibility |
| --- | --- |
| `ProtectedLayout` | Composes guard + providers + sidebar + header + `<main>` |
| `Sidebar` | Fixed desktop rail, `272px` ⇄ `76px` collapsed, tooltips when collapsed |
| `MobileSidebar` | Same nav inside a Radix drawer below `lg` |
| `SidebarNav` | Renders the nav items, active state and collapsible groups |
| `Header` | Sticky, mobile menu button, notifications, credit widget, user menu |
| `AuthGuard` | Waits for the store to load, then sends signed-out users to `/login` and gated users (unverified email, forced password change) to their screen |

- Collapsed state and expanded groups persist to `localStorage` (`dpnex.sidebar`).
- The group owning the current route opens on navigation.
- Active matching is by prefix, so `/consignments/request/42` still highlights Consignment Request.

## Design tokens

Defined once in `src/app/globals.css` and exposed to Tailwind through `@theme inline`:

| Token | Value | Used for |
| --- | --- | --- |
| `--primary` | `#0b2545` | Active nav, primary buttons, focus ring |
| `--brand-crimson` | `#8b1538` | Crimson buttons |
| `--brand-orange` | `#e2661a` | Orange buttons |
| `--background` | `#f6f8fb` | App canvas |
| `--shadow-card` | soft 2-layer | All cards |

A `.dark` block is already wired up.

## Build phases

Work is planned and tracked in [phases/](phases/README.md), one phase at a time.
