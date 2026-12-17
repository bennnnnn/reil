# Phase 1 evidence

## Scope

The first implementation uses Expo 58.1.0, React Native 0.88.1, React 19.3.0, TypeScript 6.0.3, Node 26.0.0 and pnpm 9.15.9. The local Apple toolchain is Xcode 26.5, CocoaPods 1.16.2 and iOS 26.5. The design handoff is archived unchanged. The owner authorized a public repository and designated Codex for PR review.

| Acceptance group | Observed result |
| --- | --- |
| Portable prototype baseline | Both supplied commands were attempted. Node reported MODULE_NOT_FOUND for tests/run.cjs and tests/check-design.cjs. The separate token JSON, design-reference HTML and six icon masters were also absent from the two supplied files. Recover the rest of the packet before claiming the design baseline. |
| Mobile toolchain | Frozen dependency installation, TypeScript check, the two fixture tests and both Hermes exports passed locally. The native palette and three Welcome scenes follow the HTML. The mobile build uses the original illustrated artwork extracted from the supplied HTML. |
| iPhone | All three release XCUITests passed on Veil iPhone 16 Pro Max, iOS 26.5 (23F77). The account flow created a verified local account, restored its session after relaunch, selected a PNG and MP4 in iOS Files, uploaded both to the Mac, signed out and signed back in to the same library. The Welcome, validation, picker cancellation and recovery tests also passed. [End-to-end screen recording](evidence/iphone-16-pro-max/signup-upload-login.mp4) · [Screenshots](evidence/iphone-16-pro-max/) |
| Android | The debug recovery module uses Tink AES128_GCM_HKDF_1MB with a distinct key per resource, Keystore-wrapped keysets and private no-backup storage. The local Gradle process could not bind its coordination socket in the command sandbox. The debug APK and VeilRecovery Kotlin module compiled on the GitHub runner with JDK 17 and NDK 27.3.13750724. [Android build log](https://github.com/bennnnnn/reil/actions/runs/50139175979/job/154606928439). Device execution is pending. |
| Accounts and local storage | The Better Auth service and local PostgreSQL database passed the Mailpit integration test: the same verified address recovered the same user ID, wrong and reused codes were rejected, and sign-out revoked the session. Mailpit receives local test email. PostgreSQL stored the selected 75,705-byte PNG and 32,325-byte MP4 under the authenticated account. Both recorded digests match the fixture table below. Delivery to Internet mailboxes, Apple and Google sign-in, catalogue, worker, billing and cloud recovery are pending. |
| Review and release | Request Codex review on each PR. GitHub main branch protection is active for admins and contributors. It requires one approval, dismisses stale approvals, requests code-owner review where applicable and requires the mobile, Android, iPhone and secret checks. Codex reviewed implementation commit 2e3e995 and reported no major issues. Independent security, recovery and release approvals are pending. |

## Visual reference

The original HTML was opened on this Mac and inspected in Empty Home, Populated Home, Welcome, Create account and Import files states. The local iPhone implements the same Home header, search and filters, dated media grid, empty state and bottom navigation. Uploaded originals provide the gallery previews. Account details and sign-out are in Settings. The local development build leaves the camera and app-lock controls unavailable.

## Local recovery fixtures

| Fixture | Bytes | SHA-256 |
| --- | ---: | --- |
| Generated PNG | 75,705 | `5acc3a923adceca076163b1b45236cdaff9ed711041a8d8537cc693d1aa5c48f` |
| Generated MP4 | 32,325 | `032b835b7953e623fe131b277abff2620efd657da0556792bd39d056bd18c1d7` |

iOS requests complete Data Protection on the staging directory and files, excludes the directory from backup and publishes the pair by renaming a temporary directory. The device build checks the protection class. The simulator can exercise restart, copying and hashing. Hardware lock behavior requires a physical iPhone.

## Next acceptance gate

Complete the iOS Objective-C++ Tink streaming adapter, Android private picker, cross-platform authenticated seek and corruption tests, interruption handling and two-device recovery with a larger synthetic video. Measure exact original-resource hashes on both physical platforms. Keep customer ingestion and original deletion disabled until the handoff’s recovery and consent gates pass. Existing simulator measurements and the small bundled video cannot establish that gate.
