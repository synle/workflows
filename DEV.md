# synle/workflows

Reusable GitHub Actions workflows for Node.js CI, formatting, artifact/release cleanup, and build-and-commit pipelines. This repository also runs tests, coverage, and formatting checks on pushes and pull requests.

## Quick Start

```yaml
jobs:
  ci:
    uses: synle/workflows/.github/workflows/pr-js-yarn.yml@main
    secrets: inherit
```

See [Workflows](README.md#workflows) and [Inputs](README.md#inputs) in the README for available workflows and inputs. Pin to a SHA or tag instead of `@main` for reproducible builds.

`cleanup-artifacts.yml` is not a `workflow_call` entrypoint — copy it into a consumer repo instead of referencing it with `uses:`.

## Local Development

No build output; install development dependencies before running tests and formatting checks:

```bash
npm install
npm test
npm run test:coverage
npm run format
npm run format:check
```

Changes to a `*.yml` reusable workflow must be mirrored in its `*.template.yml` sibling.

Shared agent context lives in `AGENTS.md`; portable skills belong in `.agents/skills/<name>/SKILL.md`. This repository currently has no repo-local skills to migrate.
