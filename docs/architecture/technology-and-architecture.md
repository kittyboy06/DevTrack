# Technology scope and architecture

## Required MERN stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Database | MongoDB | Store users, memberships, organizations, teams, projects, tasks, and activity. |
| Data mapping | Mongoose | Define schemas, indexes, references, and persistence validation. |
| API | Express.js | Route HTTP requests, apply middleware, validate requests, and shape responses. |
| Runtime | Node.js | Run the API server and application logic. |
| User interface | React.js | Render workspace pages, forms, boards, filters, and feedback states. |

## Supporting tools

- **Vite:** run the React development server and create the production client build.
- **JWT:** identify the authenticated user on protected API requests. Keep signing secrets in environment variables and use an explicit expiry policy.
- **bcrypt:** hash passwords before persistence and compare hashes during sign-in.
- **CSS:** implement a responsive interface without coupling the product to a large component framework.
- **API client:** use a small shared fetch wrapper (or an equivalent HTTP client) to centralize base URL, authorization headers, and error parsing.

Exact package versions should be pinned in package manifests and lockfiles when implementation begins.

## System architecture

```text
Browser
  └── React application (Vite)
       └── JSON HTTP requests with bearer token
            └── Express API (Node.js)
                 ├── Authentication middleware
                 ├── Membership and role authorization
                 ├── Request validation and route handlers
                 ├── Domain/service logic
                 └── Mongoose models
                      └── MongoDB
```

### Request path

1. React sends a request to an API resource and includes the user's authentication token when required.
2. Express parses the request and applies common security and error-handling middleware.
3. Authentication middleware verifies the token and loads the user identity.
4. Authorization logic checks organization membership and the requested action.
5. Route/controller validates request values and calls domain/database logic.
6. Mongoose reads or writes MongoDB records with schema validation.
7. Express returns a consistent JSON response; React updates the view and shows the appropriate state.

## Backend structure

```text
server/src/
  app.js                 # Configure Express and middleware
  index.js               # Load environment, connect database, start server
  config/                # Database and environment configuration
  middleware/            # Authentication, authorization, validation, errors
  models/                # Mongoose schemas
  routes/                # Resource route declarations
  controllers/           # HTTP input/output handling
  services/              # Reusable domain operations
```

Keep controllers focused on HTTP concerns; keep multi-step domain behavior out of route declarations. Avoid duplicating authorization logic across endpoints by using shared helpers or middleware.

## Frontend structure

```text
client/src/
  app/                   # App shell, router, and providers
  components/            # Reusable controls and layout elements
  features/               # Organization, project, task, and dashboard UI
  pages/                  # Route-level views
  api/                    # Shared HTTP client and resource functions
  styles/                 # Global tokens and application styles
```

Keep server state and form state explicit. Show loading, empty, success, and error states. Treat client-side role-based presentation as a usability aid; the API remains the authority for access decisions.

## Security and privacy constraints

- Hash passwords; never store or log plaintext passwords.
- Keep database URLs, JWT secrets, and deployment credentials out of source control.
- Verify organization membership on every organization-scoped read and write.
- Derive organization access from the authenticated user's membership rather than trusting a request body organization ID.
- Validate and constrain request bodies, query strings, and path identifiers.
- Use a production-appropriate CORS allowlist and HTTPS in deployment.
- Avoid overly detailed internal errors in public API responses; log server-side diagnostics without secrets.
- Apply request size limits and appropriate security headers.

## Configuration

Use environment variables for at least:

- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_ORIGIN` (or an explicit list of allowed origins)
- `PORT`
- `NODE_ENV`

Commit an `.env.example` with placeholder values, never a working secret. Document local MongoDB and hosted MongoDB setup separately where needed.

## Scope tradeoffs

The assessment is time-limited. Prioritize one complete path from authenticated user through organization/project/task APIs to persisted data and a usable React workflow. Defer real-time updates, message delivery, complex analytics, and external service integrations unless core workflows and validation are already complete.
