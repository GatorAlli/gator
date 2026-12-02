# Gator

Portfolio site for **Gator**, an independent web studio based in Dhaka, Bangladesh. Built with Next.js, React, Three.js, and Tailwind CSS.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack)
- [React 19](https://react.dev)
- [Three.js](https://threejs.org) — the rotating 3D "G" sculpture on the homepage hero
- [Tailwind CSS 4](https://tailwindcss.com)
- [shadcn](https://ui.shadcn.com) / [Base UI](https://base-ui.com) components (`components/ui`)

## Getting started

Install dependencies and run the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the site.

> **Apple Silicon note:** if `next dev` fails with `Turbopack is not supported on this platform`, the native `@next/swc-darwin-arm64` binding is missing or corrupted. Fix it with:
>
> ```bash
> rm -rf node_modules/@next/swc-darwin-arm64
> npm install @next/swc-darwin-arm64 --no-save
> ```

## Project structure

```
app/
  page.tsx            Homepage — hero, 3D GATOR logo sculpture, rotating project carousel, studio/contact sections
  work/page.tsx        Work page — detailed project case studies
  components/NavBar.tsx
  layout.tsx           Root layout, fonts, metadata
components/ui/         Shared UI primitives (button, label, …)
lib/utils.ts           Shared helpers (e.g. `cn`)
public/                Static assets — images, GLB models, video/audio
```

## Scripts

| Command         | Description                      |
| --------------- | -------------------------------- |
| `npm run dev`   | Start the dev server (Turbopack) |
| `npm run build` | Production build                 |
| `npm run start` | Serve the production build       |
| `npm run lint`  | Run ESLint                       |

## Deployment

The app deploys well to [Vercel](https://vercel.com/new), the platform built by the Next.js team. See the [Next.js deployment docs](https://nextjs.org/docs/app/building-your-application/deploying) for other options.
