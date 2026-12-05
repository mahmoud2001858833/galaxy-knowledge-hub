Task: migrate the pages listed below to the platform design tokens so each reads correctly in BOTH light and dark mode.

Read first: AGENTS.md, docs/DESIGN_SYSTEM.md, src/components/layout/PageShell.tsx. Finished examples of exactly this migration: src/pages/UserProfile.tsx, src/pages/MedicalAssistant.tsx, src/pages/Complaints.tsx.

Do the files one at a time. For each file:
1. Replace every hardcoded color class (bg-white, bg-slate-*, bg-gray-*, bg-black/*, text-slate-*, text-gray-*, text-white on dark surfaces, border-slate-*, border-white/*, light accent texts like text-cyan-300 / text-indigo-200 / text-amber-300, hex colors in className or style) with tokens:
   - page/section backgrounds -> bg-background; cards/panels -> bg-card with border border-border; subtle fills -> bg-muted
   - main text -> text-foreground; secondary -> text-muted-foreground
   - accents/active/buttons -> bg-primary text-primary-foreground, text-primary, bg-primary/10
   - headline gradient -> bg-gradient-to-l from-brand-from to-brand-to bg-clip-text text-transparent
   - semantic status colors stay semantic but readable in both modes: text-emerald-700 dark:text-emerald-300 with bg-emerald-500/10 (same pattern for red/amber/sky).
   - text-white is fine ONLY on top of a solid saturated background (e.g. bg-primary, a colored gradient button).
   - code blocks / terminal-like panels may stay dark (bg-zinc-950 text-zinc-100) because they represent code.
2. If the page uses SovereignPageLayout or its own full-screen dark wrapper, switch to PageShell + PageHeader (same title/description texts, an icon from lucide-react, crumbs: الرئيسية -> page title). Move header buttons into PageHeader `actions` — never drop a button.
3. Do NOT change logic, data, routes, Arabic texts or component structure. Never remove a button, link, text, counter or handler. Leave colors inside <canvas> drawing code, three.js/SVG drawing, chart color arrays and data files untouched. Pages marked data-preserve-dark are out of scope: skip them.
4. After each file: npx eslint <file> and npx tsc --noEmit -p tsconfig.app.json 2>&1 | grep <FileName> — no new errors.

Pages:
