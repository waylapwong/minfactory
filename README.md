# minFactory

[![CI](https://github.com/waylapwong/minfactory/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/waylapwong/minfactory/actions/workflows/ci.yml)
[![CD](https://github.com/waylapwong/minfactory/actions/workflows/cd.yml/badge.svg?branch=main)](https://github.com/waylapwong/minfactory/actions/workflows/cd.yml)

## Dokumentation

- [Dokumentation](wiki/README.md)

## Installation

```bash
cd client/ && npm install
cd server/ && npm install
```

## Start

```bash
cd client/ && npm start
cd server/ && npm start
```

## Debugging in VS Code

Open the repository in VS Code and select a configuration in **Run and Debug**:

- **Frontend** starts the Angular development server and launches the integrated Chrome debugger at `http://localhost:4200`.
- **Backend** starts NestJS in watch mode with the Node.js inspector on port `9229`.
- **Full Stack** starts both configurations together.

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
