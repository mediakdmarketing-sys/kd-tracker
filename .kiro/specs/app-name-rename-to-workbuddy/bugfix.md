# Bugfix Requirements Document

## Introduction

The application has two competing display names in use across its surfaces: "WorkInvigilator" appears in the web portal (Next.js), PWA manifest, page titles, sidebar brand, offline page, install prompts, and invite emails, while "WorkBuddy" appears in the desktop agent installer, Android app strings, and some backend references. Users see both names depending on which surface they interact with, creating a confusing and unprofessional experience. This fix unifies all user-visible display strings to "WorkBuddy". Internal code identifiers, URL schemes, database names, package IDs, and documentation files are out of scope.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user views the browser tab title on any page of the web portal THEN the system displays "WorkInvigilator" in the page title metadata

1.2 WHEN a user views the sidebar or top navigation brand THEN the system displays "WorkInvigilator" as the brand name

1.3 WHEN a user opens the PWA manifest (used for install prompts and home screen icons) THEN the system shows `name: "WorkInvigilator"` and `short_name: "WorkInvigilator"`

1.4 WHEN a user's device loses connectivity and the service worker serves the offline page THEN the system displays "WorkInvigilator" in the offline page title and body text

1.5 WHEN a user is prompted to install the web app (PWA install banner) THEN the system displays "WorkInvigilator" in the install prompt aria-label and banner copy

1.6 WHEN a new user receives an invite and views the InviteCard welcome message THEN the system displays "WorkInvigilator" in the welcome text

1.7 WHEN a user downloads their two-step verification recovery codes THEN the system uses "WorkInvigilator" as the header text and as part of the downloaded file name

1.8 WHEN a user resets their password and views the reset-password page THEN the system displays "WorkInvigilator" in both the brand span and the page metadata title

### Expected Behavior (Correct)

2.1 WHEN a user views the browser tab title on any page of the web portal THEN the system SHALL display "WorkBuddy" in the page title metadata

2.2 WHEN a user views the sidebar or top navigation brand THEN the system SHALL display "WorkBuddy" as the brand name

2.3 WHEN a user opens the PWA manifest THEN the system SHALL show `name: "WorkBuddy"` and `short_name: "WorkBuddy"`

2.4 WHEN a user's device loses connectivity and the service worker serves the offline page THEN the system SHALL display "WorkBuddy" in the offline page title and body text

2.5 WHEN a user is prompted to install the web app THEN the system SHALL display "WorkBuddy" in the install prompt aria-label and banner copy

2.6 WHEN a new user receives an invite and views the InviteCard welcome message THEN the system SHALL display "WorkBuddy" in the welcome text

2.7 WHEN a user downloads their two-step verification recovery codes THEN the system SHALL use "WorkBuddy" as the header text and as part of the downloaded file name

2.8 WHEN a user resets their password and views the reset-password page THEN the system SHALL display "WorkBuddy" in both the brand span and the page metadata title

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the app registers or invokes its URL scheme THEN the system SHALL CONTINUE TO use `workbuddy://` without modification

3.2 WHEN the Android app package is identified THEN the system SHALL CONTINUE TO use `com.kdmarketing.workbuddy` as the package ID without modification

3.3 WHEN the backend connects to or references its database THEN the system SHALL CONTINUE TO use `kdtracker` as the database name without modification

3.4 WHEN internal code variables, function names, or class names reference the app THEN the system SHALL CONTINUE TO use existing identifiers without modification

3.5 WHEN documentation or docs-only markdown files reference the app name THEN the system SHALL CONTINUE TO display their existing content without modification

3.6 WHEN the Android app displays its launcher label to the user THEN the system SHALL CONTINUE TO display "WorkBuddy" (already correct — must not regress)

3.7 WHEN any surface already showing "WorkBuddy" renders to the user THEN the system SHALL CONTINUE TO display "WorkBuddy" without change

3.8 WHEN a user interacts with any authenticated feature (login, timesheet, screenshots, payroll, leave, reports, settings, notifications, payslips, productivity) THEN the system SHALL CONTINUE TO function correctly after the display name change
