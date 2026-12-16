# AGENTS.md — Permanent Engineering & Verification Rules

## Project Identity
- **Product Name:** ARM BreastCare AI
- **Subtitle:** Explainable Breast Cancer Classification Research Platform
- **Tagline:** Data. Intelligence. Transparency.
- **Purpose:** Educational and research AI/ML portfolio platform using the Wisconsin Diagnostic Breast Cancer (WDBC) dataset (digitized Fine Needle Aspirate cellular morphology measurements). **Not** a clinically validated diagnostic system.
- **Budget:** Strictly ₹0 additional expenditure.

## Non-Negotiable Engineering Rules
1. **Preserve Existing Verified Functionality & Git History:** Never restart from scratch or rewrite Git history. Inspect before changing.
2. **Scientific & Statistical Integrity:**
   - Never fabricate training, metrics, tests, or screenshots.
   - Zero data leakage: fit imputers, scalers, feature selectors, and calibration strictly on training folds.
   - Check duplicate records before splitting; use validation/CV for threshold/hyperparameter selection, and evaluate once on the held-out test set.
   - Define positive class explicitly (`1 = Malignant`, `0 = Benign`).
   - Do not connect raw images (mammograms, ultrasounds, histopathology, screenshots, photos) to the 30-feature tabular WDBC model.
3. **Medical & Regulatory Honesty:**
   - Never claim clinical validation, hospital affiliation, regulatory approval (FDA/CE/HIPAA/GDPR), or diagnostic capability.
   - Label predictions as research benchmark outputs (`Predicted benchmark class: Benign` / `Malignant`) and calibrated/uncalibrated model scores appropriately.
   - Keep prominent educational research disclaimers on classification, results, batch exports, PDF/CSV reports, and awareness pages.
4. **Security & Privacy:**
   - Never commit secrets or expose `SUPABASE_SERVICE_ROLE_KEY` to the frontend.
   - Do not collect identifiable patient records in the public demo.
   - Prevent CSV formula injection (`=`, `+`, `-`, `@`, `\t`, `\r` prefix neutralization) in all CSV exports.
   - Validate all schemas strictly with Pydantic v2 and sanitize file uploads (size, row count, extension, MIME, schema).
5. **Verification Protocol:**
   - Every requirement in `MASTER_REQUIREMENTS.md` must be tracked with one of:
     `VERIFIED WORKING`, `IMPLEMENTED BUT UNTESTED`, `PARTIALLY IMPLEMENTED`, `PLACEHOLDER ONLY`, `NOT IMPLEMENTED`, `FAILED`, `BLOCKED`.
   - Include relevant source files, test evidence, known limitations, remaining work, and priority.
   - Never mark a requirement `VERIFIED WORKING` without running actual tests/checks after the final edit.
6. **Public Deployment Guardrail:**
   - Never push to GitHub, activate billing, or deploy publicly without explicit user approval.
