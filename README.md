# Job Applicant Tracker (TalentTrack)

Full-stack HR dashboard built with **React.js (Vite)**, **Node.js (Express)**, and **PostgreSQL**.  
Processes CSV files on the backend, validates required columns, separates email normalization and duplicate detection, commits clean records safely inside PostgreSQL transactions, highlights invalid email addresses, and exports filtered results as CSV.

---

## Features

- **CSV Upload & Strict Backend Processing**: Accepts UTF-8 `.csv` files up to 10 MB via drag-and-drop or file picker. Detects empty files, header-only files, binary/invalid file types, missing columns, malformed CSV rows, and database errors with structured JSON error responses.
- **Separated Email Normalization & Duplicate Detection**:
  - `backend/src/utils/emailUtils.js` handles BOM/zero-width stripping, trimming, lowercasing, blank-to-`NULL` normalization, and syntax validation.
  - `backend/src/services/deduplicationService.js` performs two-stage deduplication: in-file (`Set`) and against PostgreSQL inside the active transaction, reporting exact counts (`duplicateInFileCount`, `duplicateInDbCount`, `totalDuplicateCount`).
- **PostgreSQL Transactions & Audit Logs**: Every CSV import runs inside `BEGIN` / `COMMIT` / `ROLLBACK` with `ON CONFLICT (email_normalized) DO NOTHING` concurrency protection and writes metrics to `import_logs`.
- **Responsive HR Dashboard & Loading Feedback**:
  - Sidebar navigation (Dashboard, Applicants, Upload CSV, Import History) with live DB counts.
  - Statistics cards with skeleton shimmer during fetches.
  - Upload progress banner showing transfer percentage and server-side processing status.
  - Table skeleton rows and top progress bars during pagination, sorting, searching, and filtering.
- **Search, Filters, Highlighting & CSV Export**:
  - Search applicants by name or job role (debounced).
  - Filter dynamically by city (from PostgreSQL) and email validity (`All` / `Valid` / `Invalid`).
  - Highlights rows with invalid or missing emails with clear issue badges.
  - Exports filtered records as formula-injection-safe CSV.
  - Zero fake or hardcoded applicant data anywhere in the application.

---

## Folder Structure

See `backend/` and `frontend/` for cleanly separated API and UI code.

---

## Setup Instructions

### 1. Create the PostgreSQL Database

Make sure PostgreSQL is running (on Windows, PostgreSQL 19 `psql.exe` is commonly at `C:\Program Files\PostgreSQL\19\bin\psql.exe`), then create the database:

```sql
CREATE DATABASE job_applicant_tracker;
```

### 2. Configure & Start Backend

Update `backend/.env` with your PostgreSQL credentials (`DB_PASSWORD`, `DB_USER`, `DB_NAME`, `DB_PORT`), then run:

```powershell
cd backend
npm install
npm run db:init
npm run dev
```

Backend API runs at `http://localhost:5000/api`.

### 3. Configure & Start Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## CSV Format

Required columns (case-insensitive, trimmed; common aliases supported):

| Column | Required | Accepted Aliases |
| :--- | :---: | :--- |
| `full_name` | Yes | `name`, `fullname`, `applicant_name`, `candidate_name` |
| `email` | Yes | `email_address`, `e_mail`, `mail` |
| `job_role` | Yes | `role`, `position`, `job_title`, `title`, `designation` |
| `city` | Yes | `location`, `town` |
| `phone` | No | `phone_number`, `mobile`, `contact`, `contact_number` |
| `experience_years` | No | `experience`, `years_experience`, `exp_years`, `yoe` |
| `skills` | No | `skill_set`, `technologies`, `tech_stack` |
| `status` | No | `stage`, `application_status` |

Use the **Header Template** button in the Upload area to download a header-only CSV file.

---

## API Endpoints

All endpoints return a consistent JSON envelope:
- Success: `{ "success": true, "message": "...", "data": ..., "meta": ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API & PostgreSQL connectivity check |
| `GET` | `/api/applicants` | Paginated list (`search`, `city`, `emailStatus`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `GET` | `/api/applicants/stats` | Live KPI aggregates from PostgreSQL |
| `GET` | `/api/applicants/cities` | Distinct cities stored in PostgreSQL |
| `GET` | `/api/applicants/export` | Export filtered applicants as CSV |
| `POST` | `/api/applicants/import` | Upload & transactionally process CSV (`multipart/form-data`, field `file`) |
| `DELETE` | `/api/applicants/:id` | Delete an applicant record |
| `GET` | `/api/imports` | Paginated CSV import history |
