# Circle

<br />
<a href="https://vercel.com/oss">
  <img alt="Vercel OSS Program" src="https://vercel.com/oss/program-badge.svg" />
</a>

<br />
<br />

Project management interface inspired by Linear. Built with Next.js and shadcn/ui, this application allows tracking of issues, projects and teams with a modern, responsive UI.

> The BaseUI code is available on [Square UI Pro](https://pro.lndevui.com/templates/circle-baseui).

## Find a reference in Agent

Start Circle using the installation steps below and open [Agent](http://localhost:3000/lndev-ui/agent).
Write a draft, then choose **Skills → Search the web**. Search for
`React server components documentation` and choose **Insert link** to append a source
without sending your draft. In the Agent side panel, open the same search from **+**.

Circle sends the submitted search terms to [Context.dev](https://context.dev/) using
anonymous web search. Keep private information out of the search field. Your draft,
chat history and issue details stay in Circle. Search needs an internet connection
and works without an API key. Agent replies are still simulated.

To run the search directly with the dev server running, use

```sh
curl http://localhost:3000/api/web-search \
  -H 'Content-Type: application/json' \
  -d '{"query":"React server components documentation"}'
```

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

## Star History

<a href="https://www.star-history.com/#ln-dev7/circle&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=ln-dev7/circle&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=ln-dev7/circle&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=ln-dev7/circle&type=Date" />
 </picture>
</a>
