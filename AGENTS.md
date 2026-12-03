# Gator

Gator is the portfolio site for an independent web studio in Dhaka, Bangladesh. It uses React 19, TypeScript 5, Next.js 16 (App Router), Tailwind CSS 4, Three.js, and shadcn/ui with Base UI.

Update this stack when the user adds technologies such as Drizzle, a database, or Better Auth.

## Working agreements

1. Run `npx prettier --write <file>` immediately after creating or editing each file. Claude Code formats through its hook. Every other agent runs the command manually.
2. When a file or folder is added, removed, renamed, or repurposed, update the Project file structure section in the same change.
3. Treat `AGENTS.md` as canonical. `CLAUDE.md` imports it. Keep shared rules and project details in `AGENTS.md`.
4. If anything is even remotely unclear, ask the user before acting.
5. Follow Conventional Commits using the `conventional-commit` skill.

## Skills

| Name                  | Source                                                                                  | When to use                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend-design`     | [vercel-labs/agent-eval](https://github.com/vercel-labs/agent-eval)                     | Design or implement pages and UI components.                                                                                                         |
| `tailwind-v4`         | [mastra-ai/mastra](https://github.com/mastra-ai/mastra)                                 | Write, review, or refactor Tailwind v4 classes and CSS-first theme configuration.                                                                    |
| `tailwind-4-docs`     | [lombiq/tailwind-agent-skills](https://github.com/lombiq/tailwind-agent-skills)         | Look up Tailwind v4 utilities, variants, configuration, and migration details.                                                                       |
| `conventional-commit` | [github/awesome-copilot](https://github.com/github/awesome-copilot)                     | Draft or validate Conventional Commit messages.                                                                                                      |
| `create-readme`       | [github/awesome-copilot](https://github.com/github/awesome-copilot)                     | Create or revise the project README.                                                                                                                 |
| `postgres-drizzle`    | [ccheney/robust-skills](https://github.com/ccheney/robust-skills)                       | Write or review PostgreSQL schemas, queries, migrations, or Drizzle ORM code.                                                                        |
| `modern-web-guidance` | [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) | Before any HTML, CSS, or client-side JS work: look up current web platform best practices. Runs `npx -y modern-web-guidance@latest` (needs network). |
| `seo-audit`           | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)       | Audit or diagnose SEO: technical SEO, indexing, metadata, Core Web Vitals.                                                                           |
| `programmatic-seo`    | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)       | Plan SEO pages generated at scale from templates and data.                                                                                           |

## Commands

| Command                | Purpose                                     |
| ---------------------- | ------------------------------------------- |
| `npm run dev`          | Start the development server.               |
| `npm run build`        | Build the production application.           |
| `npm run start`        | Serve the production build.                 |
| `npm run lint`         | Run ESLint.                                 |
| `npm run format`       | Format the repository using Prettier.       |
| `npm run format:check` | Check repository formatting using Prettier. |
| `npm test`             | Available once a test script is configured. |

## Project file structure

```text
.                                            # Project root
├── .agents/                                 # Project agent configuration
│   └── skills/                              # Installed skills used by Codex
│       ├── conventional-commit/             # Conventional Commits skill
│       │   └── SKILL.md                     # Commit message workflow and examples
│       ├── create-readme/                   # README authoring skill
│       │   └── SKILL.md                     # README structure and writing guidance
│       ├── frontend-design/                 # Interface design skill
│       │   ├── LICENSE.txt                  # Skill license terms
│       │   └── SKILL.md                     # Frontend design and implementation guidance
│       ├── modern-web-guidance/             # Modern web platform guidance skill
│       │   ├── guides/                      # Best-practice guides (214 markdown files) grouped by topic
│       │   │   ├── accessibility/           # Accessibility guides (4)
│       │   │   ├── built-in-ai/             # Browser built-in AI API guides (5)
│       │   │   ├── css/                     # CSS guides (18)
│       │   │   ├── forms/                   # Form and input guides (19)
│       │   │   ├── html/                    # HTML guides (8)
│       │   │   ├── js/                      # JavaScript guides (6)
│       │   │   ├── performance/             # Performance and Core Web Vitals guides (29)
│       │   │   ├── privacy/                 # Privacy guides (1)
│       │   │   ├── pwa/                     # Progressive web app guides (2)
│       │   │   ├── security/                # Web security guides (17)
│       │   │   ├── ui-atoms/                # Small UI element guides (13)
│       │   │   ├── ui-behaviors/            # UI behavior and interaction guides (40)
│       │   │   ├── ui-components/           # UI component guides (23)
│       │   │   ├── user-experience/         # User experience guides (3)
│       │   │   ├── visual-design/           # Visual design guides (22)
│       │   │   ├── wasm/                    # WebAssembly guides (1)
│       │   │   └── webmcp/                  # WebMCP guides (3)
│       │   └── SKILL.md                     # Search and retrieve workflow via the modern-web-guidance CLI
│       ├── postgres-drizzle/                # PostgreSQL and Drizzle skill
│       │   ├── references/                  # Database implementation guides
│       │   │   ├── CHEATSHEET.md            # Quick Drizzle reference
│       │   │   ├── MIGRATIONS.md            # Schema migration guidance
│       │   │   ├── PERFORMANCE.md           # Database performance guidance
│       │   │   ├── POSTGRES.md              # PostgreSQL-specific guidance
│       │   │   ├── QUERIES.md               # Query patterns
│       │   │   ├── RELATIONS.md             # Relationship modeling and queries
│       │   │   └── SCHEMA.md                # Table and schema definitions
│       │   └── SKILL.md                     # PostgreSQL and Drizzle entry point
│       ├── programmatic-seo/                # Programmatic SEO skill
│       │   ├── evals/                       # Skill evaluation data
│       │   │   └── evals.json               # Evaluation prompts for the skill
│       │   ├── references/                  # Programmatic SEO reference notes
│       │   │   ├── implementation-platforms.md  # Platform-specific implementation notes
│       │   │   └── playbooks.md             # Page-type playbooks
│       │   └── SKILL.md                     # Programmatic SEO workflow
│       ├── seo-audit/                       # SEO audit skill
│       │   ├── evals/                       # Skill evaluation data
│       │   │   └── evals.json               # Evaluation prompts for the skill
│       │   ├── references/                  # SEO audit reference notes
│       │   │   ├── ai-writing-detection.md  # Spotting AI-generated writing
│       │   │   ├── international-seo.md     # Hreflang and international SEO
│       │   │   ├── local-seo-pages-and-measurement.md  # Local landing pages and measurement
│       │   │   ├── local-seo-profile-and-citations.md  # Business profile and citation cleanup
│       │   │   ├── local-seo.md             # Local SEO overview
│       │   │   ├── rankings-push.md         # Improving pages close to ranking
│       │   │   └── title-tags.md            # Title tag guidance
│       │   └── SKILL.md                     # SEO audit workflow
│       ├── tailwind-4-docs/                 # Tailwind CSS v4 documentation skill
│       │   ├── references/                  # Documentation source and usage notes
│       │   │   ├── docs-source.txt          # Upstream documentation source
│       │   │   ├── engineering-playbook.md  # Tailwind engineering workflow
│       │   │   └── gotchas.md               # Common Tailwind pitfalls
│       │   ├── scripts/                     # Documentation tooling
│       │   │   └── sync_tailwind_docs.py    # Syncs the Tailwind documentation snapshot
│       │   └── SKILL.md                     # Tailwind documentation lookup workflow
│       └── tailwind-v4/                     # Tailwind CSS v4 usage skill
│           └── SKILL.md                     # CSS-first configuration and migration guidance
├── .claude/                                 # Claude Code project configuration
│   ├── hooks/                               # Claude Code hook scripts
│   │   └── format.mjs                       # Formats edited files with Prettier
│   ├── settings.json                        # Registers the PostToolUse formatting hook
│   └── skills/                              # Symlinks to the installed skills
│       ├── conventional-commit              # Commit message skill symlink
│       ├── create-readme                    # README authoring skill symlink
│       ├── frontend-design                  # Frontend design skill symlink
│       ├── modern-web-guidance              # Modern web guidance skill symlink
│       ├── postgres-drizzle                 # PostgreSQL and Drizzle skill symlink
│       ├── programmatic-seo                 # Programmatic SEO skill symlink
│       ├── seo-audit                        # SEO audit skill symlink
│       ├── tailwind-4-docs                  # Tailwind documentation skill symlink
│       └── tailwind-v4                      # Tailwind usage skill symlink
├── .gitattributes                           # Git attributes for repository files
├── .github/                                 # GitHub repository automation
│   └── workflows/                           # GitHub Actions workflows
│       └── pages.yml                        # Builds and publishes the static Next.js site
├── .gitignore                               # Git ignore rules
├── .prettierignore                          # Paths excluded from formatting
├── .prettierrc                              # Prettier and Tailwind class sorting options
├── .vscode/                                 # VS Code workspace configuration
│   └── settings.json                        # Workspace TypeScript tooling setting
├── AGENTS.md                                # Canonical agent instructions and repository inventory
├── CLAUDE.md                                # AGENTS.md import and Claude Code notes
├── README.md                                # Project overview and setup instructions
├── app/                                     # Next.js routes and application styles
│   ├── components/                          # Components colocated with app routes
│   │   ├── ContactForm.tsx                  # Multi-step contact brief sent via mailto
│   │   └── NavBar.tsx                       # Shared navbar used by the home and work pages
│   ├── apple-icon.png                       # Apple touch icon, cropped G of the wordmark
│   ├── favicon.ico                          # Browser tab icon, cropped G of the wordmark
│   ├── globals.css                          # Tailwind CSS entry point and global theme
│   ├── icon.png                             # 512px site icon, cropped G of the wordmark
│   ├── layout.tsx                           # Root layout, metadata, and fonts
│   ├── page.tsx                             # Home page, 3D hero, and project carousel
│   └── work/                                # Work route segment
│       └── page.tsx                         # Work page, case studies, and animations
├── components/                              # Reusable components
│   └── ui/                                  # shadcn/ui primitives
│       ├── button.tsx                       # Button and its style variants
│       └── label.tsx                        # Form label primitive
├── components.json                          # shadcn/ui configuration
├── eslint.config.mjs                        # ESLint flat configuration
├── lib/                                     # Shared utilities
│   └── utils.ts                             # Class name and public asset path utilities
├── next.config.ts                           # Next.js configuration
├── package-lock.json                        # Resolved npm dependency versions
├── package.json                             # npm dependencies and scripts
├── postcss.config.mjs                       # Tailwind CSS PostCSS integration
├── public/                                  # Static files served at the site root
│   ├── cd-poster.jpg                        # Poster for the rotating CD video
│   ├── file.svg                             # Starter file icon
│   ├── gator-3d.glb                         # Home page 3D GATOR logo model
│   ├── gator-gba.glb                        # Work page 3D handheld model
│   ├── gator-logo.png                       # Gator wordmark used on the site
│   ├── globe.svg                            # Starter globe icon
│   ├── logo.png                             # Additional logo image
│   ├── next.svg                             # Next.js starter logo
│   ├── project-bilai.jpg                    # Bilai poster cover (currently unused)
│   ├── project-clean.jpg                    # Clean project cover
│   ├── project-giftour.jpg                  # Giftour project cover
│   ├── projects/                            # Project images
│   │   ├── ariq-arko.webp                   # Ariq Arko website screenshot for the home carousel and work Game Boy
│   │   ├── bilai.png                        # Bilai project image
│   │   ├── bilai.webp                       # Bilai website screenshot for the home carousel and work Game Boy
│   │   ├── clean.png                        # Clean project image
│   │   ├── felix.webp                       # Felix Controls website screenshot for the home carousel and work Game Boy
│   │   └── giftour.png                      # Giftour project image
│   ├── revolution-909.mp3                   # Work page audio track
│   ├── rotating-cd.mp4                      # Work page CD animation
│   ├── starfield.gif                        # Animated starfield background
│   ├── starfield.mp4                        # Starfield video
│   ├── terrain-poster.jpg                   # Poster for the wireframe terrain video
│   ├── vercel.svg                           # Vercel starter logo
│   ├── window.svg                           # Starter window icon
│   └── wireframe-terrain.mp4                # Work page terrain animation
├── skills-lock.json                         # Installed skill sources and revisions
└── tsconfig.json                            # TypeScript configuration and path aliases
```

## Architecture notes

- `app/layout.tsx` wraps `/` and `/work` and loads global CSS, fonts, and metadata.
- Both pages use client components for their Three.js scenes and interactive UI. Project content is defined in the route files.
- Tailwind v4 theme tokens live in `app/globals.css`. Shared shadcn/ui primitives live in `components/ui/`.
- Images, video, audio, and GLB models are served from `public/` through `publicAssetPath`.
- GitHub Actions sets `GITHUB_PAGES_BASE_PATH` for a static export to GitHub Pages.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
