# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- VIVOTEK IP camera over the local network: snapshots (published every minute, fresh on live view) and a motion detection switch, with digest or basic authentication.
- Scene triggers `camera_offline` and `camera_online`, scene actions `take_snapshot` and `set_motion_detection`, and the `camera_status` dashboard widget.
- A "Test the connection" button, and English, French, German and Spanish texts and documentation.

### Changed

- `@gladysassistant/integration-sdk` checked: already at the latest version (0.16.1).

### Removed

- The demonstration devices, weather provider and example scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-vivotek/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-vivotek/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-vivotek/releases/tag/v1.1.0
