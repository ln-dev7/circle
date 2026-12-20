# Circle

<br />
<a href="https://vercel.com/oss">
  <img alt="Vercel OSS Program" src="https://vercel.com/oss/program-badge.svg" />
</a>

<br />
<br />

Project management interface inspired by Linear. Built with Next.js and shadcn/ui, this application allows tracking of issues, projects and teams with a modern, responsive UI.

> The BaseUI code is available on [Square UI Pro](https://pro.lndevui.com/templates/circle-baseui).

## 🛠️ Technologies

- **Framework**: [Next.js](https://nextjs.org/)
- **Langage**: [TypeScript](https://www.typescriptlang.org/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)

### 📦 Installation

```shell
git clone https://github.com/ln-dev7/circle.git
cd circle
```

### Install dependencies

```shell
pnpm install
```

### Start the development server

```shell
pnpm dev
```

## Try issue link previews

With the dev server running, open [LNUI-703](http://localhost:3000/lndev-ui/issue/LNUI-703).
Choose **Issue actions (⋯) → Add link…**, paste `https://nextjs.org/` and select
**Add with preview**. Circle displays the domain and available page title or description
below the issue description. You can open, copy or remove the link.

Only request previews for public pages. Circle sends the URL to
[Context.dev](https://context.dev/) for an anonymous scrape. No API key is required.
Use **Add link** to keep the URL local or if the preview is unavailable.
Like other issue edits in this demo, links reset on reload.

To try the same endpoint from a terminal, run

```sh
curl -i http://localhost:3000/api/link-preview \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://nextjs.org/"}'
```

## Star History

<a href="https://www.star-history.com/#ln-dev7/circle&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=ln-dev7/circle&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=ln-dev7/circle&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=ln-dev7/circle&type=Date" />
 </picture>
</a>
