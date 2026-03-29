# Bug Tracker – Full Stack Application

A production-like Bug Tracker with ASP.NET Core 8 backend, Angular 17+ frontend, SQL Server + EF Core, and JWT authentication.

---

## Prerequisites

### Required
| Tool | Install |
|------|---------|
| **.NET 8 SDK** | [Download](https://dotnet.microsoft.com/download/dotnet/8.0) |
| **SQLite** | Built-in via EF Core (No install required) |
| **Node.js 18+** | Already installed (v22 detected) |

### Verify installs
```bash
dotnet --version   # should show 8.x
node --version     # v22
```

---

## Backend – BugTrackerApi

### 1. Restore & Migrate
```bash
cd d:\shivam_project\BugTrackerApi
dotnet restore
dotnet ef migrations add InitialCreate
dotnet ef database update
```

### 2. Run
```bash
dotnet run
```
Swagger UI → [https://localhost:7xxx/swagger](https://localhost:7xxx/swagger)

> 💡 The `DefaultConnection` in `appsettings.json` uses LocalDB. If you have SQL Server, update the connection string.

---

## Frontend – bug-tracker-ui

### 1. Install & Serve
```bash
cd d:\shivam_project\bug-tracker-ui
npm install        # (already done during scaffold)
npx ng serve
```
App → [http://localhost:4200](http://localhost:4200)

### 2. Update API URL (if backend port differs)
Edit `src/app/services/api.service.ts` and `src/app/services/auth.service.ts` — change `http://localhost:5000` to match your backend port.

---

## Default Connection String
```
Server=(localdb)\mssqllocaldb;Database=BugTrackerDb;Trusted_Connection=True
```

---

## Project Structure

```
d:\shivam_project\
├── BugTrackerApi\
│   ├── Controllers\          ← AuthController, TeamController, BugController, etc.
│   ├── Services\             ← AuthService, TeamService, BugService, NotificationService
│   ├── Models\               ← Company, User, Team, TeamMember, TeamInvitation, Bug
│   ├── DTOs\                 ← All request/response DTOs
│   ├── Data\                 ← AppDbContext (EF Core)
│   ├── Program.cs            ← Startup with JWT, EF Core, CORS, Swagger
│   └── appsettings.json
│
└── bug-tracker-ui\
    └── src\app\
        ├── auth\             ← LoginComponent, SignupComponent
        ├── dashboard\        ← DashboardComponent
        ├── teams\            ← TeamWorkspaceComponent
        ├── bugs\             ← PersonalBugsComponent
        ├── shared\           ← SidebarComponent
        ├── services\         ← AuthService, ApiService
        ├── guards\           ← authGuard
        ├── interceptors\     ← authInterceptor
        └── models\           ← TypeScript interfaces
```

---

## Key API Endpoints

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/auth/signup` | ❌ |
| POST | `/api/auth/login` | ❌ |
| GET | `/api/company` | ❌ |
| POST | `/api/company` | ✅ |
| POST | `/api/teams` | ✅ |
| GET | `/api/teams/my` | ✅ |
| GET | `/api/teams/{id}` | ✅ |
| POST | `/api/teams/invite` | ✅ Admin |
| POST | `/api/teams/join-request` | ✅ |
| POST | `/api/teams/respond-invitation` | ✅ |
| POST | `/api/teams/respond-join-request` | ✅ Admin |
| DELETE | `/api/teams/{id}/disband` | ✅ Admin |
| POST | `/api/bugs/personal` | ✅ |
| GET | `/api/bugs/personal` | ✅ |
| PUT | `/api/bugs/{id}` | ✅ Owner |
| DELETE | `/api/bugs/{id}` | ✅ Owner |
| POST | `/api/bugs/team/{teamId}` | ✅ Admin |
| GET | `/api/bugs/team/{teamId}` | ✅ Member |
| PUT | `/api/bugs/{id}/assign` | ✅ Admin |
| PUT | `/api/bugs/{id}/complete` | ✅ Assignee |
| PUT | `/api/bugs/{id}/approve` | ✅ Admin |
| PUT | `/api/bugs/{id}/close` | ✅ Admin |
| GET | `/api/notifications` | ✅ |
