# Versioning

OpenMessage follows [Semantic Versioning 2.0.0](https://semver.org/).

- **MAJOR** — incompatible product, storage or protocol behavior.
- **MINOR** — backward-compatible features.
- **PATCH** — backward-compatible fixes and documentation.
- Pre-release: `0.1.0-alpha.1`, `0.1.0-beta.1`, `0.1.0-rc.1`.

Every release updates `CHANGELOG.md`, the version in `package.json`, and creates
a GitHub Release with notes. Tags are immutable.

Family Alpha is `0.1.x`. A `1.0.0` release requires a validated security and
recovery review, real-device messaging across networks, and documented restore
drills.
