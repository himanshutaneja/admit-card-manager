# Professional School Admit Card Manager

React + TypeScript + Vite + Express + SQLite application for managing school admit cards.

Features:
- School and examination settings
- School logo, principal signature, class-teacher signature, and student photo uploads
- Add classes and multiple sections
- Remove classes or sections with confirmation warnings
- Add students into a selected class section
- Edit student details from each student row
- Promote selected students to a new class and section
- Remove selected students with confirmation warnings
- Ant Design tables with row actions and checkbox selection where bulk actions are needed
- CSV student import using `students_template.csv`
- Class-wise subject schedules
- Automatic roll-number assignment by class and section
- Class-wise admit-card preview, printing, and generated HTML output
- Reuses the local `school_admit_cards.db` SQLite database

Run the web app:
```bash
npm install
npm run dev
```

Then open:
```text
http://localhost:5173
```

Build and run production output:
```bash
npm run build
npm start
```

Generated admit-card HTML files are written next to the running server app: `server/generated/` in development and `dist-server/generated/` after a production build.

The old `admit_card_manager.py` Tkinter app remains in the project as a reference/backup.
