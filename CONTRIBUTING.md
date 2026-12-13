# Contributing

OpenMessage is part of the Kovina ecosystem. Read the
[Kovina standards](https://github.com/sparshsam/kovina/tree/main/standards)
before contributing.

## Workflow

1. Create a feature branch: `feat/short-description`, `fix/short-description`,
   `docs/...`, `security/...`.
2. Write a test that fails for the behavior you intend to add.
3. Implement the smallest change that makes it pass.
4. Run `npm run check`.
5. Commit with a clear message and open a pull request. Do not push to `main`.

## Rules

- No secrets, credentials, real family messages or personal data.
- No custom cryptography. Use the Matrix SDK's encryption.
- No telemetry, advertising, engagement mechanics or remote code.
- Keep simulated data clearly labelled.
- Do not introduce a dependency that duplicates the Matrix SDK's crypto, sync or
  storage responsibilities.
- Do not claim an independent security audit.

## Commits

Use conventional prefixes: `feat:`, `fix:`, `test:`, `docs:`, `chore:`,
`security:`, `refactor:`.
