# minFactory

[![CI](https://github.com/waylapwong/minfactory/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/waylapwong/minfactory/actions/workflows/ci.yml)
[![CD](https://github.com/waylapwong/minfactory/actions/workflows/cd.yml/badge.svg?branch=main)](https://github.com/waylapwong/minfactory/actions/workflows/cd.yml)

## Dokumentation

- [Dokumentation](wiki/README.md)

## Installation

```bash
npm install
npm --prefix client install
npm --prefix server install
```

## Format

From the repository root:

```bash
npm run format
npm run format:all
```

`npm run format` watches the whole repository and formats changed files; leave it running while editing.
`npm run format:all` formats the root, client, and server once while honoring the root `.prettierignore`.

Run all checks from the repository root:

```bash
npm run check
```

This formats the entire repository first, then runs the client and server lint, test, and build checks in parallel.

## Start

From the repository root:

```bash
npm start
npm run start:client
npm run start:server
```

`npm start` runs the client and server in parallel.

## Debugging in VS Code

Open the repository in VS Code and select a configuration in **Run and Debug**:

- **Frontend** starts the Angular development server and launches the integrated Chrome debugger at `http://localhost:4200`.
- **Backend** starts NestJS in watch mode with the Node.js inspector on port `9229`.
- **Full Stack** starts both configurations together.

For IDE breakpoints, start one of these VS Code configurations with `F5`.

The Angular `dev` configuration and the backend TypeScript compiler both provide source maps. The regular `npm start` scripts are unchanged.

## Test

```bash
cd client/ && npm test
cd server/ && npm test
```

## Lint

```bash
cd client/ && npm run lint
cd server/ && npm run lint
```

## Logs

```bash
heroku logs --tail
```
