# App Name Rename to WorkBuddy — Bugfix Design

## Overview

The web portal and several related surfaces display "WorkInvigilator" as the application's display name, while the desktop agent and Android app already use "WorkBuddy". This inconsistency creates a confusing user experience. The fix replaces every user-visible occurrence of "WorkInvigilator" with "WorkBuddy" across the Next.js web app, its static assets, and the Android string resource — without touching any internal identifiers, URL schemes, package IDs, documentation files, or code comments.

The fix is a pure text substitution across a well-defined set of files. There is no logic change; correctness is verified by confirming the renamed surfaces show "WorkBuddy" and that surfaces which must not change are unaffected.

## Glossary

- **Bug_Condition (C)**: A file location contains the string "WorkInvigilator" in a user-visible rendering context (page title, brand text, install prompt, invite message, offline page, recovery-code content, or PWA manifest field).
- **Property (P)**: The user-visible string at that location reads "WorkBuddy" after the fix.
- **Preservation**: Any file location where "WorkInvigilator" appears only in internal identifiers, code comments, documentation, or already-correct "WorkBuddy" strings must not be altered.
- **handleKeyPress / equivalents**: Not applicable — this bug is a data/content issue, not a logic issue. The "function" under fix is any template literal, JSX string, JSON value, or XML element value that emits the brand name to the user.
- **user-visible context**: Any string rendered in the browser UI, PWA manifest, email body/subject, file download name, or Android launcher label that an end-user reads directly.

## Bug Details

### Bug Condition

The bug manifests when a user-visible surface renders the string "WorkInvigilator" instead of "WorkBuddy". This covers JSX text nodes, metadata title strings, JSON manifest fields, HTML title/body text, aria-label attributes, email message bodies, file download names, and Android string resources.

**Formal Specification:**
```
FUNCTION isBugCondition(location)
  INPUT: location — a (file, value) pair describing one rendered string
  OUTPUT: boolean

  RETURN location.renderedValue CONTAINS "WorkInvigilator"
         AND location.context IN USER_VISIBLE_CONTEXTS
         AND location.context NOT IN INTERNAL_IDENTIFIER_CONTEXTS
END FUNCTION

USER_VISIBLE_CONTEXTS = {
  page_title_metadata, brand_span_text, pwa_manifest_name,
  pwa_manifest_short_name, offline_html_title, offline_html_body,
  install_prompt_aria_label, install_prompt_heading,
  invite_message_body, invite_email_subject, recovery_code_header,
  recovery_code_filename, android_app_name_string
}

INTERNAL_IDENTIFIER_CONTEXTS = {
  url_scheme, package_id, database_name, variable_name,
  function_name, code_comment, documentation_file
}
```

### Examples

- **manifest.json `name`**: renders "WorkInvigilator" as the PWA app name on the home screen → should render "WorkBuddy"
- **AppShell.js brand span**: sidebar shows "WorkInvigilator" next to the logo → should show "WorkBuddy"
- **TwoStepCard.js download filename**: file saves as `workinvigilator-recovery-codes.txt` → should save as `workbuddy-recovery-codes.txt`
- **InviteCard.js email subject**: email subject line reads "Welcome to WorkInvigilator" → should read "Welcome to WorkBuddy"
- **web/app/layout.js root metadata**: every tab that inherits the default title shows "WorkInvigilator" → should show "WorkBuddy"
- **android strings.xml `app_name`**: Android launcher label shows "WorkInvigilator" → should show "WorkBuddy" (note: the package ID `com.kdmarketing.workbuddy` is correct and must not change)

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- The URL scheme `workbuddy://` must remain exactly as-is in all code paths.
- The Android package ID `com.kdmarketing.workbuddy` must remain unchanged.
- The database name `kdtracker` and all Knex/SQLite references must remain unchanged.
- All code variable names, function names, class names, and import paths that contain "workbuddy" or "workinvigilator" as identifiers must remain unchanged.
- Code comments, inline documentation, and `.md` files in `docs/` that reference the old name are out of scope and must not be modified.
- The `web/public/sw.js` service-worker comment line (`// WorkInvigilator service worker.`) is a code comment — must not be changed.
- `web/components/CompanyLogo.js` JSDoc comment referencing "WorkInvigilator mark" is a comment — must not be changed.
- `backend/src/utils/device.js` regex `/WorkInvigilator|WorkBuddy|Electron/i` is an internal identifier pattern — must not be changed.
- `backend/tests/security.test.js` TOTP issuer string `otpauth://totp/WorkInvigilator` is a backend internal/test value — must not be changed.
- Surfaces already displaying "WorkBuddy" (desktop agent, `web/app/leader/page.js` if already correct, Android package references) must not regress.
- All authenticated features (login, timesheet, screenshots, payroll, leave, reports, settings, notifications, payslips, productivity) must continue to function correctly after the change.

**Scope:**
All file locations that do NOT satisfy `isBugCondition` must be completely unaffected. This includes:
- Internal identifier strings anywhere in the codebase
- Code comments and JSDoc blocks
- Markdown documentation files
- Test fixtures referencing internal protocol strings
- GitHub Actions workflow YAML comment lines

## Hypothesized Root Cause

The application was likely originally named "WorkInvigilator" and partially renamed to "WorkBuddy" during a rebranding effort. The rename was completed in the native components (desktop Electron agent, Android app package) but not carried through to the web portal's user-facing strings.

1. **Incremental rebranding**: The Android package ID and URL scheme were updated to `workbuddy` as internal identifiers, but the display strings in `strings.xml` and the web portal were left pointing to the old name.

2. **No single source-of-truth constant**: The brand name is hardcoded as a string literal in each file individually rather than imported from a shared constant. Any rename therefore requires touching every file separately — and some were missed.

3. **Static assets outside the JS module graph**: `manifest.json` and `offline.html` are static files served directly by the web server; they are not processed by Next.js's metadata system and had to be updated manually — which was not done.

4. **Root metadata inheritance**: `web/app/layout.js` defines the default `metadata.title` that all pages inherit. Because this file was not updated, every page that does not override the title still displays "WorkInvigilator", even if page-specific overrides are added.

## Correctness Properties

Property 1: Bug Condition — User-Visible Display Name Is WorkBuddy

_For any_ file location where `isBugCondition(location)` returns true (i.e., the location is user-visible and currently reads "WorkInvigilator"), the fixed file SHALL render the string "WorkBuddy" to the user at that location, with no other text in that value changed.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8**

Property 2: Preservation — Internal Identifiers and Out-of-Scope Content Are Unchanged

_For any_ file location where `isBugCondition(location)` returns false (i.e., the location is an internal identifier, code comment, documentation file, or already-correct string), the fixed file SHALL contain exactly the same bytes at that location as the original file, preserving all existing internal references, code identifiers, and documentation content.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**

## Fix Implementation

### Changes Required

The fix is a targeted string substitution in each identified file. No logic changes are needed.

---

**File**: `web/public/manifest.json`  
**Changes**:
1. `"name": "WorkInvigilator"` → `"name": "WorkBuddy"`
2. `"short_name": "WorkInvigilator"` → `"short_name": "WorkBuddy"`

---

**File**: `web/public/offline.html`  
**Changes**:
1. `<title>Offline · WorkInvigilator</title>` → `<title>Offline · WorkBuddy</title>`
2. `WorkInvigilator can't reach the server right now.` → `WorkBuddy can't reach the server right now.`

---

**File**: `web/app/layout.js`  
**Changes** (root metadata — fixes all pages that inherit the default title):
1. `title: 'WorkInvigilator'` → `title: 'WorkBuddy'`
2. `title: 'WorkInvigilator'` in `appleWebApp` → `title: 'WorkBuddy'`

---

**File**: `web/components/AppShell.js`  
**Changes**:
1. `<span className="brand-word">WorkInvigilator</span>` → `<span className="brand-word">WorkBuddy</span>`

---

**File**: `web/app/reset-password/page.js`  
**Changes**:
1. Metadata: `'Choose a new password · WorkInvigilator'` → `'Choose a new password · WorkBuddy'`
2. Brand span: `<span className="brand-word" ...>WorkInvigilator</span>` → `WorkBuddy`

---

**File**: `web/app/forgot-password/page.js`  
**Changes**:
1. Metadata: `'Forgot password · WorkInvigilator'` → `'Forgot password · WorkBuddy'`
2. Brand span: `<span className="brand-word" ...>WorkInvigilator</span>` → `WorkBuddy`

---

**File**: `web/app/change-password/page.js`  
**Changes**:
1. Metadata: `'Choose a password · WorkInvigilator'` → `'Choose a password · WorkBuddy'`
2. Brand span: `<span className="brand-word" ...>WorkInvigilator</span>` → `WorkBuddy`

---

**File**: `web/components/InviteCard.js`  
**Changes**:
1. `` `Hi ${first}, welcome to WorkInvigilator! 👋` `` → `welcome to WorkBuddy! 👋`
2. `the Help page ... shows how to install WorkInvigilator on your computer` → `install WorkBuddy`
3. Email subject: `'Welcome to WorkInvigilator'` → `'Welcome to WorkBuddy'`

---

**File**: `web/components/InstallPrompt.js`  
**Changes**:
1. `aria-label="Install WorkInvigilator"` → `aria-label="Install WorkBuddy"`
2. `Install WorkInvigilator` heading text → `Install WorkBuddy`

---

**File**: `web/app/security/TwoStepCard.js`  
**Changes**:
1. Recovery code header: `WorkInvigilator recovery codes\n...` → `WorkBuddy recovery codes\n...`
2. Download filename: `workinvigilator-recovery-codes.txt` → `workbuddy-recovery-codes.txt`

---

**Files**: All `web/app/**/page.js` files with `metadata = { title: '... · WorkInvigilator' }`  
(admin/timesheet, admin/settings, admin/screenshots, admin/reports, admin/productivity, admin/leave, admin/audit, admin/agent-updates, admin/employees, admin/employees/[id], admin/payroll, admin/payroll/rates, admin/payroll/payslip/[employeeId], security, notifications, download, help, consent, calendar, me, me/leave, me/history, me/payslips, me/payslips/[month], me/corrections, me/calendar)  
**Change pattern**: `· WorkInvigilator'` → `· WorkBuddy'` in the metadata title string of each file. The `web/app/layout.js` root fix already covers pages that inherit the default; per-page overrides must still be updated individually.

---

**File**: `android-agent/app/src/main/res/values/strings.xml`  
**Changes**:
1. `<string name="app_name">WorkInvigilator</string>` → `<string name="app_name">WorkBuddy</string>`

---

**File**: `web/app/me/page.js` (body text, not just metadata)  
**Changes**:
1. `Screenshots and activity come from the WorkInvigilator desktop agent` → `come from the WorkBuddy desktop agent`

---

**File**: `web/app/download/page.js` (body text)  
**Changes**:
1. `Install the WorkInvigilator desktop agent on your computer` → `Install the WorkBuddy desktop agent`
2. `WorkInvigilator starts in the system tray` → `WorkBuddy starts in the system tray`

---

**File**: `web/app/help/page.js` (body text, in-page UI copy)  
**Changes**: Replace all user-facing body strings referencing "WorkInvigilator" with "WorkBuddy". (The help page renders its content from a static JS array of strings displayed to users — these are user-visible copy, not documentation files.)

---

**Note on `android-agent/app/src/main/java/com/kdmarketing/workbuddy/`**  
`MainActivity.kt`, `CaptureService.kt`, and `Api.kt` contain "WorkInvigilator" in dialog titles, notification channel names, and notification content text that are user-visible on Android. These are within the Android component scope referenced in the requirements. Changes:
- `content.addView(title("WorkInvigilator"))` → `title("WorkBuddy")` in `MainActivity.kt`
- `"Please read what WorkInvigilator records"` → `"WorkBuddy records"` in `MainActivity.kt`
- `"Allow WorkInvigilator to install updates"` → `"Allow WorkBuddy to install updates"` in `MainActivity.kt`
- Notification channel name `"WorkInvigilator capture"` → `"WorkBuddy capture"` in `CaptureService.kt`
- Channel description and notification title references → `WorkBuddy` in `CaptureService.kt`
- Virtual display name `"WorkInvigilator"` in `CaptureService.kt` is a system-internal name — treat as internal identifier, do not change.

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first confirm the bug exists on unfixed code (exploratory), then verify the fix is complete and no preservation regressions were introduced.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug on UNFIXED code and confirm the root cause (hardcoded strings, no shared constant, static files not updated).

**Test Plan**: Read each identified file location and assert the rendered value equals "WorkInvigilator". On unfixed code these assertions should pass, confirming the bug is present. After the fix is applied they should fail (or be inverted to assert "WorkBuddy").

**Test Cases**:
1. **Manifest name field**: Read `manifest.json`, assert `name === "WorkInvigilator"` (confirms bug present before fix)
2. **Brand span text**: Render `AppShell.js` in a shallow test, assert brand span text is "WorkInvigilator"
3. **Recovery code filename**: Call the `download()` function in `TwoStepCard.js`, assert `a.download` contains "workinvigilator"
4. **Invite email subject**: Call the `InviteCard` subject builder, assert subject contains "WorkInvigilator"
5. **Root metadata title**: Read `web/app/layout.js`, assert `metadata.title === "WorkInvigilator"`

**Expected Counterexamples**:
- Every identified location returns "WorkInvigilator" instead of "WorkBuddy"
- Root cause confirmed: strings are hardcoded literals with no shared constant

### Fix Checking

**Goal**: Verify that for all locations where `isBugCondition` holds, the fixed file produces "WorkBuddy".

**Pseudocode:**
```
FOR ALL location WHERE isBugCondition(location) DO
  result := readRenderedValue(location, FIXED_FILES)
  ASSERT result CONTAINS "WorkBuddy"
  ASSERT result NOT CONTAINS "WorkInvigilator"
END FOR
```

### Preservation Checking

**Goal**: Verify that for all locations where `isBugCondition` returns false, the fixed file is byte-for-byte identical to the original at that location.

**Pseudocode:**
```
FOR ALL location WHERE NOT isBugCondition(location) DO
  ASSERT fixedFile(location) = originalFile(location)
END FOR
```

**Testing Approach**: Property-based testing is well-suited here because there are many file locations to check and the invariant is simple: "WorkInvigilator" must not appear anywhere in the diff except at the bug-condition locations. A diff-based scan is equivalent and practical.

**Test Plan**: Run a grep for "WorkInvigilator" across the fixed codebase, excluding documentation files, comments, and known internal identifiers. Assert zero matches in user-visible rendering contexts.

**Test Cases**:
1. **Internal identifier preservation**: Assert `workbuddy://` scheme remains unchanged in all files
2. **Package ID preservation**: Assert `com.kdmarketing.workbuddy` appears in Android files, unchanged
3. **TOTP issuer preservation**: Assert `otpauth://totp/WorkInvigilator` in `backend/tests/security.test.js` is unchanged (it is a backend internal value)
4. **Service worker comment preservation**: Assert `sw.js` first line is unchanged
5. **Functional smoke**: Key pages load without JS errors after the rename (metadata title is a string — no functional impact expected)

### Unit Tests

- Assert each changed metadata title string contains "WorkBuddy" and not "WorkInvigilator"
- Assert `InviteCard` message builder outputs "WorkBuddy" in welcome line and email subject
- Assert `TwoStepCard` download function sets filename to `workbuddy-recovery-codes.txt` and blob content header to "WorkBuddy recovery codes"
- Assert `InstallPrompt` renders aria-label "Install WorkBuddy"
- Assert `AppShell` brand span renders "WorkBuddy"

### Property-Based Tests

- **Property 1 check**: For any user session context (admin, leader, employee), the rendered page title never contains the substring "WorkInvigilator"
- **Property 2 check**: For any internal file path that is an identifier context (url scheme, package reference, database name), the string "workbuddy://" / "com.kdmarketing.workbuddy" / "kdtracker" is unchanged
- **Exhaustive location scan**: For all JS/JSX/JSON/XML/HTML files in `web/` and `android-agent/`, every occurrence of "WorkInvigilator" falls in an allowed exempt category (comment, documentation, internal identifier test fixture)

### Integration Tests

- Load the web portal in a browser and verify the tab title reads "WorkBuddy" on the login page, an admin page, and a user page
- Install the PWA and verify the home screen icon label reads "WorkBuddy"
- Trigger the offline page via DevTools and verify the title and body text show "WorkBuddy"
- Open the install prompt and verify aria-label and heading show "WorkBuddy"
- Download recovery codes and verify the filename is `workbuddy-recovery-codes.txt`
- Send a test invite and verify the email subject and body show "WorkBuddy"
- Build the Android APK and verify the launcher label shows "WorkBuddy"
