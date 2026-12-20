# BookEase

BookEase is a React/Vite frontend and Express/Mongoose API for service
appointments. Run backend and frontend commands from their respective package
directories; the repository root does not currently orchestrate npm scripts.

## Local setup

Copy the example files without committing the resulting `.env` files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

The backend defaults to port `5000`; Vite defaults to port `5173`. Configure
`VITE_API_BASE_URL` to the backend API root, including `/api/v1`. The backend
allows the two local Vite origins by default. In production, set
`CORS_ORIGINS` to a comma-separated list of exact HTTPS frontend origins.
Production also requires a `JWT_SECRET` of at least 32 bytes. Generate a
private secret locally and keep it only in the environment or an untracked
secret store.

Start the backend and frontend in separate terminals:

```powershell
Set-Location backend
npm ci
npm test
npm run dev
```

```powershell
Set-Location frontend
npm ci
npm test
npm run lint
npm run build
npm run dev
```

## Creating the first admin (Windows PowerShell)

From the repository root, run:

```powershell
Set-Location .\backend
npm run create-admin
```

The script first connects to MongoDB, then prompts for the admin name and email.
Enter the password twice; password characters are masked and are not passed as
command-line arguments. The script refuses to run if an admin already exists or
if the email belongs to any existing account. It creates the user through the
existing Mongoose save hook, which hashes the password, then reads the record
back and verifies the password hash. No public admin-registration endpoint is
provided.

To sign in, open `http://localhost:5173/login` and use the admin email and
password. A successful admin login takes you to
`http://localhost:5173/admin`; the admin routes require the authenticated
account to have the `admin` role.

## Operational requirements and limitations

- **MongoDB transactions:** Booking and rescheduling run inside MongoDB
  transactions to coordinate availability checks and prevent overlapping
  appointments. MongoDB must be a replica set or sharded cluster; a standalone
  `mongod` cannot provide the required transaction support, and the API returns
  `503` for that case. Use a transaction-capable local replica set or hosted
  MongoDB deployment.
- **Admin provisioning:** Public registration always creates a customer. Use
  the one-time PowerShell workflow above to provision the initial admin; it
  refuses to overwrite an existing account or create another admin.
- **Admin listings:** The current service list includes active services only;
  the schedule list includes available schedules only. Deactivated records are
  hidden, and the API has no reactivation workflow.
- **Authentication storage:** The browser stores bearer tokens in
  `sessionStorage`, not an HttpOnly cookie. This is compatible with the
  implemented API but remains accessible to same-origin JavaScript; review
  XSS protections and deployment security headers before production use.
- **Verification scope:** Backend tests mock persistence and transaction
  sessions. They do not prove a live MongoDB deployment supports transactions;
  verify against the configured replica set or cluster before release.

## Quality checks

Run backend tests from `backend/` with `npm test`. Run frontend tests, lint, and
the production build from `frontend/` with `npm test`, `npm run lint`, and
`npm run build`.
