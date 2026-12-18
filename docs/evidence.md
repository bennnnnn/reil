# Phase 1 evidence

## Scope

The first implementation uses Expo 58.1.0, React Native 0.88.1, React 19.3.0, TypeScript 6.0.3, Node 26.0.0 and pnpm 9.15.9. The local Apple toolchain is Xcode 26.5, CocoaPods 1.16.2 and iOS 26.5. The design handoff is archived unchanged. The owner authorized a public repository and designated Codex for PR review.

| Acceptance group | Observed result |
| --- | --- |
| Portable prototype baseline | Both supplied commands were attempted. Node reported MODULE_NOT_FOUND for tests/run.cjs and tests/check-design.cjs. The separate token JSON, design-reference HTML and six icon masters were also absent from the two supplied files. Recover the rest of the packet before claiming the design baseline. |
| Mobile toolchain | Frozen dependency installation, TypeScript check, the two fixture tests and both Hermes exports passed locally. The native palette and three Welcome scenes follow the HTML. The mobile build uses the original illustrated artwork extracted from the supplied HTML. |
| iPhone | Release XCUITests ran on Veil iPhone 16 Pro Max, iOS 26.5 (23F77). The account flow created a verified local account, restored its session after relaunch, selected a PNG and MP4 in iOS Files, uploaded both to the Mac, signed out and signed back in to the same library. The Welcome, validation, picker cancellation and recovery tests also passed. [End-to-end screen recording](evidence/iphone-16-pro-max/signup-upload-login.mp4) · [Screenshots](evidence/iphone-16-pro-max/) |
| Android | The debug recovery module uses Tink AES128_GCM_HKDF_1MB with a distinct key per resource, Keystore-wrapped keysets and private no-backup storage. The local Gradle process could not bind its coordination socket in the command sandbox. The debug APK and VeilRecovery Kotlin module compiled on the GitHub runner with JDK 17 and NDK 27.3.13750724. [Android build log](https://github.com/bennnnnn/reil/actions/runs/50139175979/job/154606928439). Device execution is pending. |
| Accounts and local storage | The Better Auth service and local PostgreSQL database passed the Mailpit integration test: the same verified address recovered the same user ID, wrong and reused codes were rejected, and sign-out revoked the session. Mailpit receives local test email. PostgreSQL stored the selected 75,705-byte PNG and 32,325-byte MP4 under the authenticated account. Both recorded digests match the fixture table below. Delivery to Internet mailboxes, Apple and Google sign-in, catalogue, worker, billing and cloud recovery are pending. |
| Review and release | Request Codex review on each PR. GitHub main branch protection is active for admins and contributors. It requires one approval, dismisses stale approvals, requests code-owner review where applicable and requires the mobile, Android, iPhone and secret checks. Codex reviewed implementation commit 2e3e995 and reported no major issues. Independent security, recovery and release approvals are pending. |

## Visual reference

The original HTML was opened on this Mac and inspected in Empty Home, Populated Home, Welcome, Create account, Import files, Settings and Photo viewer states. The local iPhone implements the same Home header, search and filters, dated media grid, empty state and bottom navigation. Uploaded originals provide the gallery previews. Account details and sign-out are in Settings. Add now offers camera capture, and Settings has PIN-based app-lock enrollment. The production lock contract still includes pattern enrollment, verified setup, preference-controlled biometrics and recovery; those parts remain incomplete.

## Settings, viewer and local transfers

The files and email account in the iPhone evidence are disposable test data. The picker, email verification, byte transfer, local storage and native share sheet use the normal application entry points.

- Compare [Settings in the supplied prototype](evidence/iphone-16-pro-max/settings-prototype.png) with [Settings on the iPhone](evidence/iphone-16-pro-max/settings.png). The account card and Access, Storage, Preferences, Information and Account groups follow the reference order. Active-session information and storage usage come from the local account. [Appearance](evidence/iphone-16-pro-max/appearance.png) preserves the account’s mode and accent after relaunch.
- The [85-second recording](evidence/iphone-16-pro-max/signup-upload-login.mp4) covers signup, selecting two files, local upload, returning login, the full-screen photo and video viewers, moving a photo into a new folder and back, Trash and restore, and appearance controls. [Photo metadata](evidence/iphone-16-pro-max/photo-about.png) shows the stored name, type, size, date added and folder.
- The 18 MiB Files test ran against a bandwidth-limited loopback link. iOS reported 27% sent in the [Home progress capture](evidence/iphone-16-pro-max/upload-progress.png). The [Transfers sheet](evidence/iphone-16-pro-max/transfer-details.png) showed bytes sent and supported cancellation. A separate run rejected the first request on the QA link. [Retry](evidence/iphone-16-pro-max/upload-interrupted.png) restarted the same selected file without reopening Files. The cancelled file was absent from Home. Successful uploads have separate [local receipts](evidence/iphone-16-pro-max/transfer-completed.png).
- The revised 18.9 MiB Files flow was rerun on **Veil iPhone 16 Pro Max, iOS 26.5** from the actual Files source picker. Selection began uploading directly. The injected first-request failure surfaced in the Home row; Retry restarted the transfer, the row showed **19%** above the All / Photos / Videos / Files filters, and cancellation left the sample absent from Home. The simulator test passed in 20.9 seconds. [Direct upload on Home](evidence/iphone-16-pro-max/direct-upload-progress.png) · [Transfer details](evidence/iphone-16-pro-max/direct-upload-details.png) · [Picker selection](evidence/iphone-16-pro-max/direct-upload-start.png).
- Codex review fixes: preserve an unknown catalogue after upload, render progress in empty Home and folder states, and restore the enrolled PIN lock before showing signed-in content after relaunch. Camera captures now copy atomically into owner-scoped, app-private storage with iOS complete Data Protection and Android no-backup storage; pending captures are restored as retryable transfers after relaunch, and successful uploads remove their staged copies. These camera flows have not been exercised on physical camera hardware. A fresh Release build and Welcome/account-entry UI test passed on the designated iPhone 16 Pro Max simulator. `pnpm typecheck`, `pnpm test` (2/2), and `git diff --check` passed. The local Android build stopped while Gradle attempted to install NDK 27.3.13750724; CI validation of this exact revision is pending.
- The [photo viewer](evidence/iphone-16-pro-max/photo-viewer.png) fills the screen. Tapping the photo hides or restores the controls. Share opened the [iOS activity sheet](evidence/iphone-16-pro-max/photo-share.png) with the selected original.
- The service integration test uploaded an original, requested six thumbnails concurrently, moved it into a folder, put it in Recently deleted, restored it and compared the exact original bytes. Another account received 404 for reads and edits. The local service retains trash until restoration. Automatic expiry is pending.
- Active transfers are managed while the app is running. Force-quit recovery of an active upload, billing and automatic backup are pending. Camera and PIN-lock paths need physical-device validation; the full app-lock contract is incomplete. Source removal stays unavailable.

## Local recovery fixtures

| Fixture | Bytes | SHA-256 |
| --- | ---: | --- |
| Generated PNG | 75,705 | `5acc3a923adceca076163b1b45236cdaff9ed711041a8d8537cc693d1aa5c48f` |
| Generated MP4 | 32,325 | `032b835b7953e623fe131b277abff2620efd657da0556792bd39d056bd18c1d7` |

iOS requests complete Data Protection on the staging directory and files, excludes the directory from backup and publishes the pair by renaming a temporary directory. The device build checks the protection class. The simulator can exercise restart, copying and hashing. Hardware lock behavior requires a physical iPhone.

## Next acceptance gate

Complete the iOS Objective-C++ Tink streaming adapter, Android private picker, cross-platform authenticated seek and corruption tests, interruption handling and two-device recovery with a larger synthetic video. Measure exact original-resource hashes on both physical platforms. Keep customer ingestion and original deletion disabled until the handoff’s recovery and consent gates pass. Existing simulator measurements and the small bundled video cannot establish that gate.
