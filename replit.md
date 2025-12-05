# CodeDuel - Competitive Programming Platform

## Overview

CodeDuel is a full-stack competitive programming platform that allows users to browse LeetCode-style problems, write code solutions, and execute them in real-time. The platform features a dual-server architecture with a React/TypeScript frontend and a Python/Flask backend, integrating with external APIs for problem data and code execution.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React with TypeScript
- **Build Tool**: Vite (development server on port 5000)
- **UI Components**: Radix UI primitives with shadcn/ui components
- **Styling**: TailwindCSS v4 with custom design tokens
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter (lightweight client-side routing)
- **Code Editor**: Monaco Editor (VSCode's editor component)
- **Animations**: Framer Motion

**Design System:**
- Custom font stack: Space Grotesk (headings), Inter (body), JetBrains Mono (code)
- Theme-aware components supporting dark mode
- Consistent spacing and elevation system with custom CSS variables
- Replit-specific UI customizations (hover-elevate, active-elevate utilities)

**Key Pages:**
- Problem List: Browse and filter coding problems
- Problem Solve: Split-panel interface with problem description and code editor
- Leaderboard: User statistics and rankings
- Contest: Upcoming and active coding contests
- Auth: Login/registration flows

**State Management Approach:**
- Server state managed via React Query with infinite stale time
- Query client configured for optimistic updates and error handling
- Credential-based authentication with session cookies

### Backend Architecture

**Dual-Server Design:**
The application runs two separate servers that communicate via HTTP:

1. **Node.js/Express Server** (port 5000 in production, varies in dev):
   - Serves the compiled React application
   - Proxies API requests to Python backend
   - Manages static file serving
   - Handles Vite development middleware in dev mode
   - Spawns and monitors Python backend process

2. **Python/Flask Server** (port 8000):
   - REST API for problem data and code execution
   - CORS-enabled for cross-origin requests
   - Handles LeetCode API integration
   - Manages code submission and execution

**Rationale**: This separation allows using Python for computational tasks (code execution, API integrations) while leveraging Node.js ecosystem for frontend tooling and build processes.

**API Endpoints** (Python Backend):
- `/api/health`: Health check and configuration status
- Problem fetching endpoints (proxied from LeetCode API)
- Code execution endpoints (via Judge0 integration)

**Data Storage:**
- **Development**: In-memory storage via MemStorage class
- **Production**: PostgreSQL with Drizzle ORM (configured but not yet integrated)
- **Schema**: User table with username/password authentication
- Database migrations stored in `/migrations` directory

**Proxy Pattern:**
The Node server acts as a reverse proxy, forwarding all `/api/*` requests to the Python backend. This provides a unified API surface while maintaining service separation.

### Code Execution System

**Language Support:**
- Python 3
- JavaScript
- C++
- Java
- C, Go, Rust, TypeScript (via language ID mappings)

**Execution Flow:**
1. User submits code in Monaco editor
2. Frontend sends code + language to `/api/execute` endpoint
3. Python backend formats request for Judge0 API
4. Code executed in sandboxed environment
5. Results (stdout, stderr, execution time) returned to frontend
6. UI displays results with syntax highlighting

**Alternatives Considered:**
- Local code execution: Rejected due to security concerns
- Custom sandbox: Rejected due to complexity; Judge0 provides battle-tested isolation

### Authentication Strategy

**Current Implementation:**
- In-memory user storage for development
- Password-based authentication (to be enhanced with hashing)
- Session-based authentication via cookies

**Planned Enhancement:**
- PostgreSQL user storage via Drizzle ORM
- Bcrypt password hashing
- JWT tokens for API authentication
- OAuth integration (GitHub, Google)

### Build and Deployment

**Development Mode:**
- Frontend: Vite dev server with HMR
- Backend: Python Flask with auto-reload
- Started together via `start.sh` script or `npm run dev`

**Production Build:**
1. Client built via Vite → `dist/public`
2. Server compiled via esbuild → `dist/index.cjs`
3. Dependencies bundled to reduce syscalls and improve cold start
4. Static files served from compiled distribution

**Build Optimizations:**
- Allowlist of dependencies to bundle (reduces file I/O)
- Externalized dependencies not in allowlist
- Source maps for debugging

## External Dependencies

### Third-Party APIs

**LeetCode API** (`alfa-leetcode-api`):
- **Purpose**: Fetch coding problems, user profiles, contest data
- **Base URL**: `https://alfa-leetcode-api.onrender.com`
- **Key Endpoints**:
  - `/daily`: Daily challenge problem
  - `/problems`: Problem list with filtering
  - `/:username`: User profile and statistics
  - `/select?titleSlug=`: Individual problem details
- **Caching**: 5-minute TTL on problem data to reduce API calls

**Judge0 API** (RapidAPI):
- **Purpose**: Secure code execution in multiple languages
- **Configuration**: Requires `RAPIDAPI_KEY` environment variable
- **Fallback**: Application functions without it (execution disabled)
- **Language Mapping**: Internal mapping of language names to Judge0 language IDs

### Database

**PostgreSQL** (via Drizzle ORM):
- **Connection**: Via `DATABASE_URL` environment variable
- **Schema Management**: Drizzle Kit for migrations
- **Current Status**: Configured but using in-memory fallback
- **Tables**: Users table with UUID primary keys

### External Services

**MongoDB** (Optional):
- **Purpose**: Alternative data storage mentioned in backend docs
- **Status**: Not actively used; PostgreSQL is primary choice
- **Configuration**: Via `MONGODB_URI` environment variable

### Build-Time Dependencies

- **esbuild**: Server bundling and compilation
- **Vite**: Frontend build and development server
- **TailwindCSS**: Style processing
- **TypeScript**: Type checking and compilation
- **Drizzle Kit**: Database schema management and migrations

### Development Tools

- **Replit Plugins**:
  - Runtime error modal overlay
  - Meta image tag injection for OpenGraph
  - Code cartographer (dev mode only)
  - Development banner (Replit environment only)

### UI Component Libraries

- **Radix UI**: Accessible component primitives (accordion, dialog, dropdown, etc.)
- **Monaco Editor React**: Code editor integration
- **Embla Carousel**: Carousel functionality
- **Recharts**: Charting library (configured, not actively used)