# UI and navigation

Colours, type, components and writing rules are in [DESIGN.md](../DESIGN.md).

The menu is defined once in `src/components/navigation.js` and used by the sidebar, the phone menu, the breadcrumbs and search:

- **Today**
- **Communication**: Messages, Announcements
- **My work**: Attendance, Shift swaps, Tasks, Projects, Leave, Reports
- **Hospital**: Directory, Documents, IT helpdesk, My equipment
- **Administration**: Employees, Departments, Publish announcements, Report templates, Branches, Roles and permissions, Audit log

Desktop has a sidebar that can be collapsed, tablets have an icon rail, and phones have a top bar, a tab bar and a "More" sheet. `Ctrl K` (or `Cmd K`) opens search across pages, people, announcements and documents.

Each item lists the permission it needs, so people only see pages they can use. This is for clarity only: every API route checks the permission again.

Every screen handles loading, empty, error, offline and no-access states through `Loaded` in `src/components/ui.js`. Any "New" form can be opened by link with `?new=1`.

New starters see a "Your first steps" list on Today until each step is done, based on what they have really done.
