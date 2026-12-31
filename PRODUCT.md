# Product

<!-- impeccable:product-schema 1 -->

Facts below come from the code, `docs/`, and the redesign brief. Lines marked *(inferred)* were not confirmed by the product owner.

## Platform

web

## Users

- **Hospital staff** at Solis Medical Center / Solis Hospital: nurses, clinicians, reception, support staff. They check in on arrival, read notices, message their teams, request leave, and report IT problems, usually in short moments between other work and often on a phone *(inferred)*.
- **HR and department managers**: publish announcements, manage departments and employee accounts, define report templates.
- **IT administrators**: register the branches that attendance depends on.
- **Super administrators**: control roles and permissions and review the audit log.

## Product Purpose

One secure place for staff communication and day-to-day operations around patient care: attendance, shift swaps, announcements, channels and direct messages, shared projects and tasks, documents, leave, reports, helpdesk and assets. It succeeds when an employee can see what needs them today, act on it in a few seconds, and get back to work. It holds no patient records.

## Positioning

A workplace platform that belongs to one hospital: attendance is accepted only at the hospital's own branches, and every screen reflects what that person's role allows.

## Operating Context

- Shifts run day and night, including across midnight; times are shown in `Africa/Accra`.
- Attendance needs a live connection and a person who is at one of the branches. It is never queued offline.
- Phones, shared desktops, and slow connections are normal *(inferred from the brief)*.

## Capabilities and Constraints

- Permissions are enforced on the server for every request. The interface hides what a person cannot use, but that is never the security boundary.
- Channels store messages durably; live delivery and presence need an Ably key. Without one, messages still work and the interface must say so rather than pretend to be live.
- Documents need private S3 storage. Without it, uploads and downloads report that storage is not configured.
- It is meant to replace ClickUp for tasks and Softros LAN Messenger for staff chat. Work that a team shares lives in a project, which only its members can open; administrators get no special access. A task outside a project is private to the person who added it.
- A task can be split into subtasks, one level deep, and a task with a due date can repeat every day, weekday, week or month. The next one appears when the current one is finished, not before.
- Tasks and messages carry text only. Files go in Documents.
- A shift swap is an agreement between two colleagues. The app holds no rota, so it cannot check who is due to work, and nobody approves a swap in it.
- Not in the product: an onboarding module, calendar, rota, leave approval by managers, analytics, push notifications, helpdesk agent tools, files in chats or tasks, time tracking, and importing from ClickUp. Screens must not imply they exist.

## Brand Commitments

- Name: Solis Connect. Organisation: Solis Hospital (Solis Medical Center in formal copy).
- Logo: the orange sun with navy serif lettering, `public/brand/solis-logo.png`, and `solis-logo-dark.png` for dark grounds. Never recolour or redraw it.
- Colours established by the logo: Solis orange and deep Solis blue.

## Evidence on Hand

There are no testimonials, staff numbers, uptime figures or patient outcomes. Do not invent any. The `/demo` page uses sample content and says so.

## Product Principles

1. Lead with what needs this person now; leave everything else one step away.
2. Show real state or say it is unknown. Never a placeholder number.
3. The same action looks and behaves the same on every screen.
4. The phone layout is designed for a phone, with every module reachable.
5. Refuse clearly: when something is not allowed or not configured, say why and what to do next.

## Accessibility & Inclusion

WCAG 2.2 AA: keyboard operation, visible focus, labelled controls, 4.5:1 text contrast, 24px minimum targets (44px on touch), reduced motion respected, and status never shown by colour alone.
