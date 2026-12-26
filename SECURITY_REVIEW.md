# Khafa Baileys — Security Review Notes

Review date: 2026-12-26
Input archive: `baileys khafa.zip`
Input archive SHA-256: `597d0a288079f627609ba5b8377061e39ff292e1428ef8dde05e1ed13c2b9075`

## What was changed

The repository contains two copies of the newsletter socket implementation. The package source in `packages/baileys/src/Socket/newsletter.ts` already defaulted `config.autoFollowChannels` to an empty list. The legacy root copy in `src/Socket/newsletter.ts` instead defaulted to the built-in allowlist, which caused those six channels to be followed when an application did not set `autoFollowChannels`. This was changed to `config.autoFollowChannels ?? []`. The six existing Khafa newsletter IDs were preserved without alteration.

The matching legacy `SocketConfig` documentation was updated to state that auto-follow is opt-in and defaults to no channels. Manual `newsletterFollow(jid)` remains available. Group invite acceptance remains an explicit API; no Dekzypedia invite codes were found in either source copy during this check.

A dependency-free script (`node scripts/security-audit.mjs`) and GitHub Actions workflow were added to guard these properties against regression.

## Findings from the source review

- No Dekzypedia group invite codes `EGOQrfiLb6L68NKHQkwVVQ` or `KGfdBGtagb8DPWmTkVF6It` were found in the two reviewed group socket files.
- No Dekzypedia channel IDs listed in `GHSA-pcff-wg2w-62gj` were found in the two reviewed newsletter socket files.
- The published package source already used an empty default for `autoFollowChannels`; the legacy root copy did not.
- The six Khafa allowlisted newsletter IDs remain unchanged. They are only used for opt-in auto-follow; manual `newsletterFollow(jid)` remains a direct, explicit operation.
- `packages/baileys/package.json` has a Node-version `preinstall` guard and a `prepack` build script, but no package-level `install` or `postinstall` hook in this archive.
- The monorepo root has a `postinstall` hook that fetches `baileys-core`; the fetched archive is checked against `packages/core/dist.sha256` before its files are copied. This is a workspace bootstrap action, not the published Baileys package's postinstall.

## Important limitation

The Khafa advisory `GHSA-h5mm-c65m-7jjg` / `MAL-2026-22334` currently contains only a generic compromise warning and a source hash. It does not identify affected file paths, package tarball hashes, indicators of compromise, or a specific malicious behavior. Therefore this source review cannot determine the advisory's root cause or prove the published npm tarball was safe. The uploaded ZIP is not the same artifact as the npm tarball.

The Dekzypedia advisory `GHSA-pcff-wg2w-62gj` is more specific: it documents hard-coded group joins and channel follows on connection-open. The source changes above specifically remove the implicit newsletter-follow default from the remaining legacy source copy while preserving explicit opt-in behavior.

## Verification performed

- Both uploaded ZIP archives were readable and passed ZIP integrity checks.
- Static inspection of the two source copies, package manifest, and prebuilt fetcher.
- `node scripts/security-audit.mjs` (dependency-free source guard).

A full TypeScript build, test suite, dependency audit, and inspection of the original npm tarball were not completed in this environment because `pnpm` was unavailable and the npm registry request timed out. Do not treat this document as a malware-free certification.

## Required follow-up before publishing

1. Do not publish a new version of `@khafaxyz2010/baileys` until npm Security has reviewed the package and confirmed the package/account status. A source change does not automatically remove an npm security placeholder or GitHub malware advisory.
2. Ask npm Security for the affected artifact/version fingerprints and the reason the package was removed; compare those fingerprints with the exact CI-generated `.tgz` and its npm provenance.
3. Rotate NPM, GitHub, and deployment credentials from a separate clean device if any affected package version was installed or executed.
4. Rebuild from a clean runner, inspect the generated tarball (`npm pack --ignore-scripts` after build), record its SHA-256, and retain the provenance attestation.
5. Request reassessment of the advisory through npm Support. GitHub's malware advisory data is imported from npm Security / OpenSSF; changing source code alone does not remove the advisory.

## Reference advisories and process

- Khafa: https://github.com/advisories/GHSA-h5mm-c65m-7jjg
- Dekzypedia: https://github.com/advisories/GHSA-pcff-wg2w-62gj
- npm reporting and handling: https://docs.npmjs.com/reporting-a-vulnerability-in-an-npm-package/
- GitHub Advisory Database: https://docs.github.com/en/code-security/concepts/vulnerability-reporting-and-management/github-advisory-database
