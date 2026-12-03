# Implementation Plan

- [ ] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - WorkInvigilator Display Name Present
  - **CRITICAL**: Write this test BEFORE implementing the fix
  - **CRITICAL**: This test MUST FAIL on unfixed code — failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior — it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples demonstrating the bug exists across each user-visible location
  - **Scoped PBT Approach**: Scope the property to the concrete set of bug-condition locations defined by `isBugCondition` in the design
  - For each location in the set below, read the file/render the component and assert the rendered value contains "WorkBuddy" and NOT "WorkInvigilator":
    1. `web/public/manifest.json` → `name` and `short_name` fields
    2. `web/public/offline.html` → `<title>` text and body paragraph text
    3. `web/app/layout.js` → `metadata.title` root default and `appleWebApp.title`
    4. `web/components/AppShell.js` → brand span inner text
    5. `web/app/reset-password/page.js` → metadata title string and brand span text
    6. `web/app/forgot-password/page.js` → metadata title string and brand span text
    7. `web/app/change-password/page.js` → metadata title string and brand span text
    8. `web/components/InviteCard.js` → welcome message body and email subject string
    9. `web/components/InstallPrompt.js` → `aria-label` attribute and heading text
    10. `web/app/security/TwoStepCard.js` → recovery code blob header and `a.download` filename
    11. All `web/app/**/page.js` files → any metadata title containing `· WorkInvigilator`
    12. `web/app/me/page.js` → body copy referencing the desktop agent
    13. `web/app/download/page.js` → body copy install instructions
    14. `web/app/help/page.js` → user-facing body string array
    15. `android-agent/app/src/main/res/values/strings.xml` → `app_name` string value
    16. `android-agent/app/src/main/java/com/kdmarketing/workbuddy/MainActivity.kt` → dialog/UI title strings
    17. `android-agent/app/src/main/java/com/kdmarketing/workbuddy/CaptureService.kt` → notification channel name and content text
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (each location still contains "WorkInvigilator" — this is correct and proves the bug exists)
  - Document counterexamples found (e.g., "`manifest.json name` is 'WorkInvigilator' instead of 'WorkBuddy'")
  - Mark task complete when test is written, run, and failures are documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Internal Identifiers and Out-of-Scope Content Unchanged
  - **IMPORTANT**: Follow observation-first methodology — run UNFIXED code with non-buggy inputs and record results
  - Observe and record each of the following values on UNFIXED code:
    - `workbuddy://` URL scheme in any file that references it (e.g., deep-link handlers)
    - `com.kdmarketing.workbuddy` package ID in Android manifests and Kotlin files
    - `kdtracker` database name in backend config and Knex references
    - `web/public/sw.js` first comment line (`// WorkInvigilator service worker.`)
    - `web/components/CompanyLogo.js` JSDoc comment referencing "WorkInvigilator mark"
    - `backend/src/utils/device.js` regex `/WorkInvigilator|WorkBuddy|Electron/i`
    - `backend/tests/security.test.js` TOTP issuer string `otpauth://totp/WorkInvigilator`
    - `android-agent/…/CaptureService.kt` virtual display name `"WorkInvigilator"` (system-internal name)
  - Write property-based tests asserting these observed values are unchanged — each file location that does NOT satisfy `isBugCondition` must be byte-for-byte identical before and after the fix
  - Property: for all file locations where `isBugCondition(location) = false`, the value at that location is unchanged by the fix
  - Practical implementation: grep/scan for "WorkInvigilator" across the fixed codebase; assert every remaining match is in one of the known exempt categories (comment, internal identifier, test fixture, documentation)
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (confirms baseline — these values exist and must be preserved)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [ ] 3. Fix: replace "WorkInvigilator" display name with "WorkBuddy" in all user-visible surfaces

  - [ ] 3.1 Static assets — manifest and offline page
    - `web/public/manifest.json`: `"name": "WorkInvigilator"` → `"WorkBuddy"`, `"short_name": "WorkInvigilator"` → `"WorkBuddy"`
    - `web/public/offline.html`: `<title>Offline · WorkInvigilator</title>` → `Offline · WorkBuddy`, body paragraph `WorkInvigilator can't reach the server right now.` → `WorkBuddy can't reach the server right now.`
    - _Bug_Condition: isBugCondition(location) where location.context IN {pwa_manifest_name, pwa_manifest_short_name, offline_html_title, offline_html_body}_
    - _Expected_Behavior: each location.renderedValue reads "WorkBuddy" after fix_
    - _Preservation: sw.js comment must not be touched; no other changes to these files_
    - _Requirements: 2.3, 2.4_

  - [ ] 3.2 Root metadata — web/app/layout.js
    - `title: 'WorkInvigilator'` → `title: 'WorkBuddy'` (default metadata title)
    - `title: 'WorkInvigilator'` in `appleWebApp` block → `title: 'WorkBuddy'`
    - This change propagates the fix to all pages that inherit the root default title
    - _Bug_Condition: isBugCondition(location) where location.context = page_title_metadata_
    - _Expected_Behavior: all pages inheriting root metadata display "WorkBuddy" in tab title_
    - _Preservation: no logic changes; all other metadata fields unchanged_
    - _Requirements: 2.1_

  - [ ] 3.3 Brand components — AppShell.js and InstallPrompt.js
    - `web/components/AppShell.js`: `<span className="brand-word">WorkInvigilator</span>` → `WorkBuddy`
    - `web/components/InstallPrompt.js`: `aria-label="Install WorkInvigilator"` → `"Install WorkBuddy"`, heading text `Install WorkInvigilator` → `Install WorkBuddy`
    - _Bug_Condition: isBugCondition(location) where location.context IN {brand_span_text, install_prompt_aria_label, install_prompt_heading}_
    - _Expected_Behavior: sidebar brand and install prompt read "WorkBuddy"_
    - _Preservation: CompanyLogo.js JSDoc comment must not be touched_
    - _Requirements: 2.2, 2.5_

  - [ ] 3.4 Auth pages — reset-password, forgot-password, change-password
    - `web/app/reset-password/page.js`: metadata title `'Choose a new password · WorkInvigilator'` → `'· WorkBuddy'`; brand span `WorkInvigilator` → `WorkBuddy`
    - `web/app/forgot-password/page.js`: metadata title `'Forgot password · WorkInvigilator'` → `'· WorkBuddy'`; brand span `WorkInvigilator` → `WorkBuddy`
    - `web/app/change-password/page.js`: metadata title `'Choose a password · WorkInvigilator'` → `'· WorkBuddy'`; brand span `WorkInvigilator` → `WorkBuddy`
    - _Bug_Condition: isBugCondition(location) where location.context IN {page_title_metadata, brand_span_text}_
    - _Expected_Behavior: auth page titles and brand spans read "WorkBuddy"_
    - _Preservation: no logic or styling changes_
    - _Requirements: 2.1, 2.2, 2.8_

  - [ ] 3.5 User communication — InviteCard.js
    - Welcome message: `` `Hi ${first}, welcome to WorkInvigilator! 👋` `` → `welcome to WorkBuddy! 👋`
    - Help install copy: `install WorkInvigilator on your computer` → `install WorkBuddy on your computer`
    - Email subject: `'Welcome to WorkInvigilator'` → `'Welcome to WorkBuddy'`
    - _Bug_Condition: isBugCondition(location) where location.context IN {invite_message_body, invite_email_subject}_
    - _Expected_Behavior: invite messages and email subject read "WorkBuddy"_
    - _Preservation: template literals outside user-visible text unchanged_
    - _Requirements: 2.6_

  - [ ] 3.6 Security — TwoStepCard.js recovery codes
    - Blob header text: `WorkInvigilator recovery codes\n` → `WorkBuddy recovery codes\n`
    - Download filename: `workinvigilator-recovery-codes.txt` → `workbuddy-recovery-codes.txt`
    - _Bug_Condition: isBugCondition(location) where location.context IN {recovery_code_header, recovery_code_filename}_
    - _Expected_Behavior: downloaded file is named workbuddy-recovery-codes.txt with header "WorkBuddy recovery codes"_
    - _Preservation: no changes to 2FA logic, QR generation, or TOTP issuer_
    - _Requirements: 2.7_

  - [ ] 3.7 Per-page metadata titles — all web/app/**/page.js overrides
    - For every `page.js` file containing `· WorkInvigilator'` in a metadata title string, replace `WorkInvigilator` with `WorkBuddy`
    - Covers: admin/timesheet, admin/settings, admin/screenshots, admin/reports, admin/productivity, admin/leave, admin/audit, admin/agent-updates, admin/employees, admin/employees/[id], admin/payroll, admin/payroll/rates, admin/payroll/payslip/[employeeId], security, notifications, download, help, consent, calendar, me, me/leave, me/history, me/payslips, me/payslips/[month], me/corrections, me/calendar
    - _Bug_Condition: isBugCondition(location) where location.context = page_title_metadata_
    - _Expected_Behavior: each page tab title reads "WorkBuddy"_
    - _Preservation: only the display name string changes; routing, layout, and all other metadata unchanged_
    - _Requirements: 2.1_

  - [ ] 3.8 Body copy pages — help, download, me
    - `web/app/me/page.js`: `Screenshots and activity come from the WorkInvigilator desktop agent` → `WorkBuddy desktop agent`
    - `web/app/download/page.js`: `Install the WorkInvigilator desktop agent` → `Install the WorkBuddy desktop agent`; `WorkInvigilator starts in the system tray` → `WorkBuddy starts in the system tray`
    - `web/app/help/page.js`: replace all user-facing body string array entries that contain "WorkInvigilator" with "WorkBuddy"
    - _Bug_Condition: isBugCondition(location) where location.context = page_title_metadata OR user-visible body copy_
    - _Expected_Behavior: all body copy reads "WorkBuddy"_
    - _Preservation: no changes to links, icons, or logic_
    - _Requirements: 2.1, 2.2_

  - [ ] 3.9 Android — strings.xml, MainActivity.kt, CaptureService.kt
    - `android-agent/app/src/main/res/values/strings.xml`: `<string name="app_name">WorkInvigilator</string>` → `WorkBuddy`
    - `android-agent/…/MainActivity.kt`: dialog title `title("WorkInvigilator")` → `title("WorkBuddy")`; `"Please read what WorkInvigilator records"` → `"WorkBuddy records"`; `"Allow WorkInvigilator to install updates"` → `"Allow WorkBuddy to install updates"`
    - `android-agent/…/CaptureService.kt`: notification channel name `"WorkInvigilator capture"` → `"WorkBuddy capture"`; channel description and notification title references → `WorkBuddy`
    - **DO NOT** change the virtual display name `"WorkInvigilator"` in `CaptureService.kt` — that is a system-internal name, not user-visible
    - _Bug_Condition: isBugCondition(location) where location.context IN {android_app_name_string, dialog title, notification channel name}_
    - _Expected_Behavior: Android launcher label, dialogs, and notification channel show "WorkBuddy"_
    - _Preservation: package ID com.kdmarketing.workbuddy unchanged; virtual display name unchanged_
    - _Requirements: 2.1, 2.2, 3.2_

  - [ ] 3.10 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - User-Visible Display Name Is WorkBuddy
    - **IMPORTANT**: Re-run the SAME test written in task 1 — do NOT write a new test
    - The test from task 1 asserts each location reads "WorkBuddy" and not "WorkInvigilator"
    - When this test passes it confirms the expected behavior is satisfied at every identified location
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed across all surfaces)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [ ] 3.11 Verify preservation tests still pass
    - **Property 2: Preservation** - Internal Identifiers and Out-of-Scope Content Unchanged
    - **IMPORTANT**: Re-run the SAME tests written in task 2 — do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions — workbuddy:// scheme, com.kdmarketing.workbuddy, kdtracker, sw.js comment, CompanyLogo.js JSDoc, device.js regex, security.test.js TOTP issuer all unchanged)
    - Confirm all preservation assertions still hold after fix

- [ ] 4. Checkpoint — Ensure all tests pass
  - Run the full test suite (exploration test + preservation tests)
  - Confirm Property 1 passes: every user-visible location reads "WorkBuddy", none reads "WorkInvigilator"
  - Confirm Property 2 passes: every internal identifier, comment, and out-of-scope string is unchanged
  - Optionally run a grep for "WorkInvigilator" across `web/` and `android-agent/` to confirm zero matches outside the known exempt categories
  - Ask the user if any questions arise before marking the spec complete
