# SECURITY_REPORT.md — ARM BreastCare AI

**Audit Date:** 2026-12-16  
**Scope:** Backend FastAPI API, ML Artifact Loading, CSV Batch Processing, Frontend Auth/Storage, Secrets, and Deployment Config.

---

## 1. Security Findings Identified at Baseline & Remediations Applied

| Area | Baseline Finding | Remediation Implemented | Status |
|---|---|---|---|
| **Fake Medical Image Upload & Misleading Auth Key** | `Upload.jsx` accepted images/PDFs and simulated CNN predictions; `MedicalChatBot.jsx` referenced `VITE_SUPABASE_PUBLISHABLE_KEY` | Retired `Upload.jsx` and `MedicalChatBot.jsx`; redirected `/upload` to `/batch` (strict 30-feature CSV only) | **Mitigated** |
| **API Route Shadowing** | Mounting `api_router` at `""` shadowed React SPA routes (`/models`, `/dataset`) and risked mismatched routing | Restricted root mount to `GET /health` only; added `/api/*` 404 guard & `os.path.abspath` path traversal check in `serve_spa` | **Mitigated** |
| **CSV Formula Injection (CWE-1236)** | No CSV export sanitization | Added `sanitize_csv_cell` prefixing `'`, neutralizing `=`, `+`, `-`, `@`, `\t`, `\r` in all batch & history CSV exports (verified by pytest) | **Mitigated** |
| **File Upload Abuse** | No batch upload validation | Enforced `.csv` extension, MIME whitelist, 2 MB byte cap (`413`), 500-row limit (`400`), strict Pydantic v2 bounds, and strictly in-memory processing (no disk retention) | **Mitigated** |
| **Rate Limiting & DoS** | No request throttling | Added `slowapi` rate limiting (`120/min` global, `60/min` `/predict` & `/explain`, `20/min` `/batch-predict`, `30/min` `/report`; live `429` verified) | **Mitigated** |
| **Security Headers & Error Leakage** | Global exception handler exposed `str(exc)` | Removed exception string exposure in 500 handler; added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` | **Mitigated** |
| **Admin Telemetry Exposure** | No admin authorization | `/api/admin/metrics` returns `403` unless `ADMIN_API_KEY` is configured and matched via `X-Admin-Key` | **Mitigated** |
| **Local Auth Auto-Register Bug** | Local demo `signInWithPassword` silently created accounts for any unknown email | Fixed `client.js` so `signInWithPassword` strictly rejects unregistered or wrong-password logins | **Mitigated** |
| **Supabase PII Minimization** | `supabase/schema.sql` collected `phone`, `date_of_birth`, `medical_files` | Removed PII fields & `medical_files` from `supabase/schema.sql`; retained `profiles` + `predictions` with `auth.uid() = user_id` RLS | **Mitigated** |

---

## 2. Secrets & Serialization Checklist
- Verified `.env`, `backend/.env`, `frontend/.env` are gitignored and not present in repository commits.
- `SUPABASE_SERVICE_ROLE_KEY` is never referenced in `frontend/`.
- Serialized `.pkl` and `.pt` artifacts are generated strictly locally/in CI by `backend/ml/train.py` (never loaded from untrusted external uploads).
- Platform makes **no** claims of HIPAA, GDPR, FDA, or CE compliance.
