# إدارة البرنامج — implementation and activation

The former sidebar button had no click handler or administration screen. The project contract explicitly requires users, roles/grants, backend authorization and audit history. This implementation provides that administrative workflow without changing costing/tax rules or duplicating finance configuration.

## What the tab contains

| Section | Working behavior |
| --- | --- |
| المستخدمون | Server-paginated search, account selection, create user, edit display name, assign multiple existing roles, activate/deactivate and reset another user's password. Usernames remain stable; accounts are not deleted. |
| الأدوار والصلاحيات | Server-supplied catalog describing the six roles currently enforced by the API. Select grants in the user editor. This is not a custom-role designer promising permissions the backend does not support. |
| بيانات المصنع | Versioned factory name, phone and address. Name updates the application heading/title and loads after authenticated startup. No tax/currency/accounting rule changes. |
| سجل الإدارة | Search and server pagination, actor/time/target/reason, expandable before/after values, CSV export of the displayed page. Passwords/hashes are excluded. |
| حالة النظام | Actual successful API/database snapshot, database name, server time and user/audit/closed-period counts. Explicitly states limits rather than presenting fake backup/device/period-close buttons. |

All signed-in users also have **تغيير كلمة مروري** in the sidebar, requiring their current password and matching new-password confirmation. The main administration tab is for system administrators only; the server repeats the authorization checks independently of button visibility.

These users are **software login accounts**. Production's worker registry remains the source for workers and wages; adding a worker does not automatically grant access to the ERP or create a login.

The existing six roles are `system_admin`, `production_manager`, `production_operator`, `finance_manager`, `finance_operator`, and `finance_viewer`. Multiple roles combine capabilities. Master-data writes and raw receipts retain their current administrator-only rule. Dedicated warehouse/sales roles, editable permission definitions and device-bound sessions are separate follow-ups; they are not silently added by this screen.

## Activate an existing database

**Close the ERP window and stop the API with Ctrl+C first.** Migration 018 adds the session-version fields used by the updated authentication code, so apply it before restarting the updated API. Migrations through 017 must already exist. Existing users, roles, orders, stock and financial postings are preserved.

From the project root in Windows PowerShell:

```powershell
cd C:\Users\HP\source\wood-factory-erp
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\enable-administration.ps1
```

The execution-policy option applies to this PowerShell process; it does not change the machine's execution policy. The script checks the existing schema, creates a PostgreSQL custom-format backup in the container, copies it to a uniquely named ignored `.dump` file in the repository root, then applies **only** `018_program_administration.sql` with `ON_ERROR_STOP`. It stops on failure. It does not reset a Docker volume or rerun old migrations. Binary dump data uses `docker cp`, avoiding Windows PowerShell 5.1 binary-redirection corruption. Container database/user names are resolved without displaying passwords.

A completed backup command is not a proved restore. Keep the backup private and perform restore rehearsal separately. The script requires Docker access from the user's terminal. It was syntax-checked here but could not be executed in this agent's restricted environment.

Restart API:

```powershell
cd C:\Users\HP\source\wood-factory-erp\apps\api
npm.cmd run start:dev
```

In a separate terminal:

```powershell
cd C:\Users\HP\source\wood-factory-erp
dotnet run --project apps\desktop\WoodFactoryErp.Desktop
```

Sign in using the existing administrator, then open **إدارة البرنامج**. No existing password is replaced by migration. New installations initialize all migrations through 018 on an empty database. Do not copy `.env.example` over an existing `.env`.

## Daily use and controls

Select **مستخدم جديد**, enter a unique ASCII login (3–60 letters/digits/`.`/`_`/`-`), Arabic display name and password (12–128 characters, not whitespace-only), choose roles and provide a reason. Review the confirmation before saving. A user without roles retains authenticated general read access but cannot post production/finance or administer the application.

Select an existing user to edit the display name, active flag and roles. Password fields do not change through the ordinary save button. Use the separate reset action with a reason and confirmation. For your own password, use **تغيير كلمة مروري** and enter the current password. Deactivation preserves all referenced history.

Every administration mutation is one PostgreSQL transaction with an operation identity, actor-bound HMAC request fingerprint and immutable audit record. Passwords appear neither in audit snapshots nor persisted operation payloads. Password hashes use random-salt scrypt compatible with the existing login implementation.

Changes to password/access increment the user's session version. Previously issued tokens stop working, including after account reactivation; current role lookup continues to apply. Legacy tokens without a version are treated as version zero until a subsequent account change revokes them. Modifying your own account signs you out after acknowledgment. You cannot disable your own administrator account or remove your own administrator role. The service serializes administrative mutations and protects the last active administrator.

Edits carry an expected version; a stale user/settings form rejects instead of overwriting somebody else's changes. Business operation IDs also share the existing cross-domain namespace. A rejected write has no partial user, role, settings or audit effect.

Administration is online-only. An uncertain request retains its exact operation ID in process memory for retry; submitting different data while that result is unknown is blocked. It checks the returned operation ID before acknowledging success. Password-bearing requests are never placed in the disk outbox; signing out clears transient state. If the app is closed after an uncertain outcome, refresh from the server after signing in before making another change. Unique logins and version checks prevent blind duplicate account/edit creation.

## API and schema

| Route | Authorization |
| --- | --- |
| `GET /api/administration` | Active system administrator |
| `GET /api/administration/users?search=&page=0` | Active system administrator; 25 per page |
| `GET /api/administration/audit?search=&page=0` | Active system administrator; 25 per page |
| `GET /api/administration/settings` | Any active authenticated user; public factory contact data only |
| `POST /api/administration/commands` | Active system administrator for account/settings commands; any active user for their own `change_password` |

Migration 018 adds `users.session_version` and `users.admin_version`, singleton `program_settings`, immutable `administration_operations` and `administration_audit`. It is additive and can be safely re-executed for this slice; this does not make older migrations replay-safe. No session tokens or plaintext passwords are stored in these new tables.

Financial accounts/tax policies stay in finance, labor rates in production and items/units/warehouses in master data. Period close/allocation, full device registration/sync, scheduled backups and a restore UI remain explicit system-level gaps. Completing this tab does not by itself make the entire ERP financially release-ready.

## Verification

API/desktop compile; 200 non-socket Node checks pass and six opt-in PostgreSQL suites skip. The new administration service tests cover authorization, stale edits, self/last-admin protection, password hashing, revocation, replay, rollback, redaction and read-only snapshots. Actual Avalonia smoke covers all five sections, server-driven roles, masked passwords, account selection, confirmation, branding, audit pagination and sign-out cleanup. Existing four UI/SQLite smoke programs pass too. Build/analyzer/platform warnings remain.

Run:

```powershell
cd apps\api
npm.cmd test
```

`tests/administration-postgres.test.cjs` requires `ADMINISTRATION_TEST_DATABASE_URL` naming an explicitly disposable database. It applies all migrations in an isolated random schema and tests real create/reset/change/grant/deactivate/reactivate, token invalidation, immutable history, setting replay and concurrent retries. It drops only its generated schema. The agent could not run this test because database/socket access remains denied. The existing HTTP route check also remains blocked here; no connected acceptance is claimed.

Desktop smoke:

```powershell
dotnet run --project tests\AdministrationUiSmoke
```

Connected acceptance after activation: create a finance viewer, verify it cannot write/administer, reset its password, verify an old session rejects, change roles/deactivate/reactivate and verify history plus session revocation, save factory settings, test a stale edit, review/export the audit, then confirm normal order/production/finance navigation. Keep the existing admin session available until the second test account signs in successfully.
