# Incident & Sprint Triage Dashboard

<!--toc:start-->

- [Incident & Sprint Triage Dashboard](#incident-sprint-triage-dashboard)
  - [Prerequisities](#prerequisities)
  - [Run locally](#run-locally)
    - [Installation](#installation)
    - [Start dev server](#start-dev-server)

<!--toc:end-->

The project tries to mimic a typical workflow that team of engineers
developing client-facing products organize and ship fixes to incidents,
triages and issues reported from users.

## Prerequisities

- [pnpm](https://pnpm.io/)
- [vite 8.4.0](https://vite.dev/)
- [typescript 7.0.2](https://www.typescriptlang.org/)
- [react 19.3.1](https://react.dev/)
- [zod 4.6.7](https://zod.dev/)
- [vercel cli](https://vercel.com/docs/cli)

## Run locally

### Installation

```sh
git clone git@github.com:grokud/triage-dashboard.git
cd triage-dashboard
pnpm install
pnpm i -g vercel
```

### Start dev server

```sh
vercel dev
```

The app listens on [http://localhost:3000/](http://localhost:3000/)
