# Veil — complete design and Claude handoff

Updated December 10, 2026. This single document combines all eight Markdown documents from the reviewed packet. The companion HTML design, design-token JSON, icon masters, tests and validation images remain separate files in this folder.

**Scope:** follow the user's active request. This is an HTML design and future implementation handoff. The implementation directions below apply when implementation is explicitly requested; their presence does not authorize starting a native app, backend, deployment or publication during a design-only task.

**Confirmed catalogue:** 100 GB costs US$6.99/month or US$49.99/year. The contextual 200 GB upgrade costs US$9.99/month or US$69.99/year. After verified effective paid expiry, the library has the specified 90-day retention/export window with advance notices and renewal safeguards.

All source content is retained, with heading levels and document links adapted for this combined file. The dated validation below describes the previously tested prototype; consolidating documentation adds no new native implementation or security evidence. The packet integrity manifest is regenerated for this single-Markdown edition.

1. [Implementation instructions](#implementation-instructions)
2. [Packet overview and opening instructions](#packet-overview)
3. [Delivery status, first assignment and owners](#delivery-status)
4. [Core engineering and product contract](#core-contract)
5. [Production and design review](#production-review)
6. [Team workflow and release ownership](#team-workflow)
7. [Regression checks and test guidance](#regression-checks)
8. [Recorded validation and screenshots](#validation-evidence)


---

<a id="implementation-instructions"></a>

## 1. Build Veil for iOS and Android

Build and verify the production implementation of Veil end to end. Veil is a subscription cloud library that lets people move selected photos and videos off their phones, keep original quality and reopen their files from a new device. Someone seeing a locked phone or a notification should learn as little as possible about the contents.

<a id="implementation-instructions-start-here"></a>

### Start here

**Current state.** This is a browser prototype, design system, production contract and portable regression suite. It is not a production mobile app or deployed service. Start with [Packet overview and opening instructions](#packet-overview) and [Delivery status, first assignment and owners](#delivery-status); record new implementation evidence there. Browser checks establish fixture behavior only.

**First assignment.** Record the portable baseline, initialize the implementation repository and pin a compatible native toolchain. Deliver Phase 1 as a small, runnable feasibility build on both physical platforms: protected staging, the streaming-encryption/playback bridge and one recoverable synthetic photo/video selection. Return commands, commit/build IDs, measured results and specific pending dependencies. Keep original removal disabled until the corresponding source class passes recovery and consent. Continue independent work while external inputs are pending; never substitute simulated success for a pending gate.

**Authority.** The user's confirmed decisions and later explicit changes govern this packet. Within it, the core handoff governs production services, security, the four-product catalogue and retention; the production review governs native visual corrections and release gates; tokens govern native visual values; the HTML governs interaction and copy where those contracts do not override it. Team workflow governs review and release ownership. A disagreement must be resolved in the contract and the affected fixture together.

Read [Production and design review](#production-review) before implementing a screen. Its priority findings give the first production fixes and the evidence needed to release. Use `veil-design-tokens.json` for native theme, text, layout and motion values. Open `veil-design-reference.html` to compare a chip, transfer state, or type style in either theme and all six accents. The reference is an implementation aid. The shipping app starts at the routes below.

1. Open `veil-prototype.html` locally in a browser. The controls outside the phone jump to review states. Walk through Welcome, First load offline, Empty Home, Populated Home, Verified save, a verified move, a denied removal, a file import, a purchase and lock/recovery. Use the prototype as the reference for the screens, wording, gestures and motion.
2. Read [Core engineering and product contract](#core-contract) for the production contract and [Team workflow and release ownership](#team-workflow) for review, staging and release ownership. Its screen matrix, storage and billing rules, device requirements and implementation decisions govern the production behavior. The HTML models the interaction. Real device permissions, verified store events and server state govern what a production screen can claim. Keep the prototype available as a design fixture.
3. Run `node tests/run.cjs` and `node tests/check-design.cjs` from the extracted project. Record both results as the starting baseline. Preserve the approved interaction states in native tests. Preserve the reviewed behavior for unavailable prices and pending erasure. Apply the native accessibility dimensions and motion timings in the design tokens.
4. Work in the supplied project repository, or initialize one when starting from this packet. Deliver working mobile apps, API, auth service, worker, store integration, infrastructure configuration and tests. Continue through the phases below and leave runnable outputs and a release evidence record.

<a id="implementation-instructions-home-and-save-feedback"></a>

### Home and save feedback

| What is known on the signed-in phone | What to render |
| --- | --- |
| The first catalogue request is in flight and there is no local snapshot | **Loading your files…** with a quiet spinner. Reduced Motion uses a static mark. |
| The phone is offline and has never loaded this account’s catalogue | **Connect to load your files** and **Retry**. Retry checks connectivity and repeats the read when possible. Reconnecting also starts a read. |
| A successful response confirms zero active files | **No files yet** with one contextual **Add photos, videos or files**. The bottom Add action stays available. |
| A protected snapshot exists for this account and installation | Render it immediately after unlock, including a previously confirmed empty result. Keep a populated Home browsable offline. When every file is in a folder, show **No files on Home** and retain **Search all files**. |

Persist a successful catalogue revision, its scope and its rows in one local transaction. A missing database, an initial empty array and an unsuccessful request all mean the file count is unknown. An empty page with another cursor cannot establish that the whole account is empty. Preserve queued imports through a failed read. On sign-out, clear the local listing. Accept a late response only for the still-authorized account, device and session.

Show **Saved to Veil** only after cloud verification. Use a checkmark, a polite status announcement and the semantic success pair in all six accents. Light uses `#246B4E` on `#E8F2EB`. Dark uses `#9BD2B4` on `#21372A`. Keep selected chips in the account accent. A verified copy with an original still in Photos remains an incomplete move until the OS reports removal.

<a id="implementation-instructions-repository-and-environments"></a>

### Repository and environments

| Area | Deliver in the implementation repository |
| --- | --- |
| Mobile | A shared React Native/TypeScript app using Expo development builds, native projects/config plugins where required, typed API client, protected SQLite, background transfers, incoming shares, secure playback and store billing. Keep OS-specific code close to the integration it supports. |
| Services | A FastAPI API and Python worker sharing models, migrations and a transactional job table, plus a Cloudflare Worker for bounded upload parts. A separate Better Auth Node service handles email OTP, Apple and Google. Route user content and billing operations through the authenticated API. |
| Configuration | Pin compatible toolchain/dependency versions and commit lockfiles and migrations. Include a local development environment, a Render deployment definition, example environment files with descriptions and a validation command that names missing settings without printing values. |
| Verification | Unit and PostgreSQL integration tests, contract tests generated from the API schema, native end-to-end scenarios, visual references, sandbox billing evidence and a restoration drill. Keep the browser prototype suite independently runnable. |

Provide a root README with copyable commands for a fresh checkout. Include the Cloudflare Worker deployment and its staging end-to-end test. Cover dependency installation, starting dependencies, applying auth and app migrations, seeding a development account, launching the API/worker/auth and opening each development build. Provide equally specific commands for linting, type checks, tests, build/archive and staging smoke tests. Run those commands from a clean checkout before calling the build reproducible.

Local development may use PostgreSQL in a container, S3-compatible local object storage, an email inbox and deterministic fixtures. Production and staging use separate provider projects, key material, identities, webhook audiences and store environments. Ensure production fails configuration checks if a demo login, fixed OTP, fixture receipt, plaintext-key provider or review-state hook is enabled. Test signed R2 uploads, mobile provider sign-in, KMS wrapping and store events against the actual provider sandboxes before recording integration success.

<a id="implementation-instructions-build-sequence"></a>

### Build sequence

| Phase | Deliverable and exit test |
| --- | --- |
| 1 · Native feasibility | On both platforms, prove private picker access, encryption/decryption with cross-platform seeks, protected staging across restart, and scoped deletion consent with a disposable original. Capture the pre/post hashes. A Photos asset that cannot be safely identified or fully recovered keeps its original and offers the supported copy path. |
| 2 · One paid customer journey | From a fresh install, sign in, reach empty Home, pick a photo and video together, complete a sandbox purchase and upload directly through the admitted transfer path. Kill/reopen during upload. After server verification, decline native removal once, then explicitly retry. Confirm one cloud item and one quota charge per file. Export both originals on the second phone and compare their resource hashes. |
| 3 · Complete the reference UI | Implement all screens and states in the matrix, including folders, viewer actions, files/audio, optional PIN or pattern, device-specific biometric unlock, appearance, transfers, notifications and account actions. Exercise the denied, offline, cancelled, pending, expired and retry paths. Test a retained pending direct-camera capture and an incoming multi-file share with account switching. |
| 4 · Billing and lifecycle | Test all four products, restore, cancellations, renewal, grace/hold, refund/revocation and resubscription in both stores. Prove 30-day Trash and the separate 90-day expired-paid-library deadline, advance notices, renewal/purge reconciliation, reservation expiry, concurrency, sync deletions, full account erasure, device revocation, and recovery on a replacement phone. |
| 5 · Release candidate | Produce signed internal builds when signing access is available, run the device and accessibility matrix, exercise backup restoration and rollback in staging, and reconcile the service costs against measured usage. Include review instructions and the actual privacy, support and deletion destinations for each store. |

Keep production work moving when one provider credential is missing. Implement its adapter, contract tests and configuration validation, then exercise independent features. Preserve an explicit pending entry for the real integration and finish it when the owner supplies access. Only the account owner can provide or approve commercial terms, organization identity, signing access and publication.

<a id="implementation-instructions-verification"></a>

### Verification

From the extracted folder, run the two baseline commands under Start here with Node.js 22 or later. They run offline with built-in modules. Record the current check counts and outcomes from the actual output rather than a historical total. The design check compares the six prototype accents with the native tokens, the visual reference with the token file, and the foreground/background pairs with their contrast targets. For native implementation use these additional release checks.

- **Gallery performance.** Follow the 10,000-item protocol in the core handoff. Record the p95 cached unlock-to-gallery time and frame timing on both release devices. Confirm that scrolling fetches thumbnails, the viewer returns to the same position and transfer updates leave tiles mounted.
- **Visual fidelity.** Capture Welcome, first load online and offline, confirmed empty Home, cached Home offline, a verified save with the rose accent, populated Home, the Folders directory, an empty folder, a populated folder, the viewer with controls visible and hidden, Add sources, paywall, Settings, lock and a failed transfer. Compare against the same scenario in the HTML using matched appearance, accent, dimensions and text size. Cover small and large phones, long names, large text, reduced motion, screen-reader actions for gestures and keyboard and safe-area insets. On Home, each type filter pairs its icon with its visible label. Confirmed empty Home has one contextual Add action and a decorative photo, video and file mark. Home shows unfiled items and a single Folders link. Follow it to the directory, open a folder and add a test file there. Confirm its thumbnail appears only inside the folder in normal browsing. Search from Home, move it to another folder, then restore a trashed file to its original location. Back returns from the folder to the same place in Folders. Back again restores Home’s type filter, search, date and scroll position. Sign-out presents Cancel and Sign out.
- **Authorization and device privacy.** Test with two independent accounts on one phone and the same account on two phones. Protect previews on lock/background, pause playback and deny stale sessions at the API. Check that logs, crash attachments, push messages and app-switcher snapshots contain no sensitive details. Preserve authenticated read/export during the 90 days after effective paid expiry and enforce the disclosed deadline only after store reconciliation. Cloud retention jobs never silently discard a sole pending local capture.
- **Required first two-phone test.** Use a real iPhone and Android phone against staging. On phone A, record the original byte length and SHA-256 of a synthetic photo and large video, then start a move. Interrupt the upload partway, terminate the app and resume. Confirm that both originals survive the interruption. Cancel or deny the first source-removal prompt after verification. On phone B, sign in as the same account, download both originals and compare every resource’s length and SHA-256 with the fixtures. Confirm one cloud record and one quota charge per item. Reopen the move on A and explicitly approve removal. Verify only the selected originals leave Photos. Repeat with the platforms reversed. Attach the measurements and OS outcomes to the build. Enable removal for a source class only after it passes.
- **Data durability.** Prove that a camera capture survives a cleared preview cache and failed upload. Simulate radio loss, worker restarts, out-of-order or duplicate events and a full disk. Compare the separate original resource hashes after export on the second device. Exercise the documented 20 GB limit on actual supported devices.
- **Network and app lock.** Over cellular, move a photo while an automatic backup waits for Wi-Fi. Confirm its original is removed only after verification. Test the PIN and device unlock options on phones with face recognition, fingerprints or no enrolled sensor. Enroll a pattern through Choose and Repeat. Lock Veil and draw on the unlabeled 3×3 grid. Lifting the finger checks the stroke. A match opens Veil. An incorrect stroke gives brief feedback and clears the trace. Verify the daily grid has no visible Clear, Unlock or Continue button. Finish a pattern using a keyboard or screen reader, check the failed-attempt cooldown and exercise blank account verification on a phone without a device credential.
- **Completion evidence.** Track each acceptance group with build/commit, environment, OS/device, command or steps, expected result, observed result and evidence. Mark it passed, failed, or pending with the specific dependency. Deliver a reproducible test report, deploy/rollback instructions, known restrictions and a prioritized release-blocker list. Report sandbox transactions and actual-device runs separately from mock runs.

<a id="implementation-instructions-product-boundaries"></a>

### Product boundaries

The six 1024-pixel PNG masters in `assets/app-icons/` supply the colors shown in Appearance. Build the platform icon resources from those masters. On each supported phone, apply a color, quit and relaunch, and confirm that the operating system shows the chosen icon with the name Veil.

Follow Home · Add · Settings and the approved copy. Use the **Settings implementation and native acceptance** section of the core handoff for page order, copy and service behavior. Validate the signed-out web deletion entry and both public policies alongside the native Settings flows. Keep the neutral lock screen, a single full-screen viewer, the three viewer actions, About under More, and ordinary platform accessibility equivalents for touch gestures. Ship the automatic welcome preview and meaningful loading/success/failure feedback. The outside review menu, test media and scenario switcher are development fixtures. Recipient accounts, public share links, whole-device duplicate scanning and referrals are outside V1. The product permits deliberate share/export of a copy and explains where other copies can remain.

Use `100-monthly` ($6.99), `100-yearly` ($49.99), `200-monthly` ($9.99) and `200-yearly` ($69.99) as the confirmed USD catalogue. The 200 GB pair is contextual when 100 GB is full or a selected batch cannot fit 100 GB but can fit 200 GB. These internal keys map to real store records; production always reads localized store prices. Apply the core handoff's 90-day expired-paid-library policy. Validate all four price scenarios against measured recovery and retention costs before launch. Keep public identities and URLs configurable. No live credentials or signing keys belong in this packet. A reviewed build, confirmed release inputs and the owner's publication decision conclude the release process.

---

<a id="packet-overview"></a>

## 2. Veil handoff packet

This folder contains the interactive reference, native design values, production contracts and offline regression checks for Veil. Production iOS/Android apps and backend services are not implemented by this packet.

<a id="packet-overview-open-and-verify"></a>

### Open and verify

Open `veil-prototype.html` directly in a browser. The controls outside the phone select review scenarios. Open `veil-design-reference.html` for the component/token reference. No account, network connection or package installation is required for either reference.

With Node.js 22 or newer, run these from this folder:

```sh
node --version
node tests/run.cjs
node tests/check-design.cjs
node tests/check-packet.cjs
```

Run the interaction, design and packet-integrity checks and record the actual output, date and packet/commit version. A failing check exits nonzero. The first two commands exercise modeled interactions and token consistency. The third compares this delivered revision with `packet-manifest.json` to catch mixed or changed files; it is not a digital signature. Update the manifest only when intentionally creating a reviewed new packet revision. Use physical devices, staging integrations and independent review for production claims.

See [Validation](#validation-evidence) for the measured results and rendered references included with this revision.

<a id="packet-overview-read-in-this-order"></a>

### Read in this order

1. [Delivery status](#delivery-status): what exists, first assignment, pending inputs and evidence.
2. [Implementation instructions](#implementation-instructions): implementation instructions, sequence and deliverables.
3. [Core handoff](#core-contract): production behavior, source/format support, security, pricing, retention and service contracts.
4. [Production review](#production-review): native visual corrections and acceptance gates.
5. [Team workflow](#team-workflow): repository, review, staging, release and ownership.
6. [Test notes](#regression-checks), `veil-design-tokens.json`, `veil-design-reference.html` and `assets/app-icons/`.

Explicit user decisions govern the packet. The core contract governs production services/security/commercial rules; the review's native corrections and tokens govern native presentation; the prototype governs remaining interaction/copy. Resolve any disagreement in the contract and its affected fixture together.

<a id="packet-overview-confirmed-product-decisions"></a>

### Confirmed product decisions

| Product | USD charge | When offered |
| --- | --- | --- |
| `100-monthly` | $6.99/month | Initial 100 GB offer |
| `100-yearly` | $49.99/year | Initial 100 GB offer |
| `200-monthly` | $9.99/month | Contextually when 100 GB is full or the selected batch cannot fit 100 GB but fits 200 GB |
| `200-yearly` | $69.99/year | Same contextual 200 GB offer |

Use real localized store quotes in production. A plan selection never grants entitlement or authorizes an unfittable upload.

After verified effective paid expiry, retain authenticated read/export for 90 days, with advance notices and cancellation of scheduled erasure for renewal effective before the deadline. Required notice failure or unknown store state holds destructive work for retry/review. Thirty-day Trash, explicit account deletion, actual backup expiry and sole pending local captures have separate rules. The [core retention contract](#core-contract-ninety-days-after-effective-paid-expiry) defines the exact behavior.

The first implementation target is native feasibility and one recoverable mixed photo/video journey across an iPhone and Android phone. Keep original removal off for every unproven source class. No security score, audit or production-readiness guarantee is supplied by this packet.

---

<a id="delivery-status"></a>

## 3. Delivery status and implementation start

Updated December 10, 2026. This is an implementation packet, not a shipping mobile app. Statuses describe evidence actually supplied; pending work must not be reported as passed.

<a id="delivery-status-current-state"></a>

### Current state

| Area | State | Evidence / next gate |
| --- | --- | --- |
| Browser interaction reference | Supplied | `veil-prototype.html`, simulated accounts/services and local review scenarios. |
| Native design specification | Supplied | Semantic tokens, offline component reference, six PNG icon masters and native acceptance guidance. |
| Portable regression suite | Passed for this revision | Interaction checks: 212 passed in 13 suites; token/reference parity and 102 tested contrast pairs passed. See [Recorded validation and screenshots](#validation-evidence); re-run after edits. |
| Browser layout/accessibility/playback | Rendered layout smoke checks passed; native/assistive/playback evidence pending | Seventeen scripted states checked at 406 px and 320 px, including 200% root text scaling. No recorded script error or measured horizontal panel/control overflow. Screenshots and metrics supplied. This does not establish VoiceOver/TalkBack behavior, actual device text scaling, native playback or physical-device performance. |
| Native apps and platform adapters | Not implemented in this packet | First feasibility builds, pinned versions and physical-device results pending. |
| API/auth/worker/gateway and cloud storage | Contracts supplied; production implementation pending | Real configuration, migrations, deploys, key wrapping and provider tests pending. |
| Billing, required notices and erasure | Contract plus browser fixtures | Four actual store mappings, sandbox transactions, notice delivery, renewal/purge reconciliation and physical cleanup remain pending. |
| Cloud account hardening | Production requirement; implementation pending | Reviewed passkey/second-factor and recovery, provider evidence, session and account-takeover tests. Existing entry fixture is OTP/OAuth. |
| Independent security/recovery review | Pending | No independent audit or perfect-security claim. Record reviewer, scope, findings and resolved gates. |
| Publication | Pending owner decision | Exact signed candidates, policy/support routes, funded costs and release approval required. |

<a id="delivery-status-first-assignment-for-claude"></a>

### First assignment for Claude

1. Record the two portable baseline runs and keep the prototype suite independently runnable.
2. Initialize the implementation repository and root setup guide. Pin a compatible Expo/RN/native toolchain, auth/API tooling, lockfiles and migrations after building both native configurations. Keep fixtures outside production entry points.
3. Produce Phase 1 native feasibility using generated media: private source access, protected staging through restart, cross-platform encryption/decryption and authenticated seek, and scoped consent with a disposable source. Preserve pre/post bytes and hashes. Keep customer media and unproven source-removal paths disabled.
4. Return runnable commands, commit/build IDs, profile/dependency versions, device/OS, expected/observed results and evidence for each gate. Mark unavailable hardware, credentials or independent review pending with the exact dependency. Continue independent implementation work while those inputs are pending.

The next milestone is one mixed photo/video import or move that survives interruption, verifies once, survives a denied removal and restores exact originals on the other platform. Complete the wider UI after that path is sound. The [core evidence gates](#core-contract-pinned-feasibility-and-evidence-gates) define what may be enabled.

<a id="delivery-status-owner-and-input-register"></a>

### Owner and input register

Role names below are responsibilities to assign, not named people who have already accepted them. Store secrets in the implementation's secret system, never in this register.

| Input/decision | Owner role | Current status | Blocking point |
| --- | --- | --- | --- |
| 100 GB $6.99 monthly / $49.99 yearly; 200 GB $9.99 monthly / $69.99 yearly, contextual eligibility | Product owner | Confirmed by user; internal IDs recorded in core | Implement fixtures now; real store mapping/activation still pending. |
| 90 days from effective paid expiry, notices/read-export/timely-renewal cancellation | Product owner | Confirmed by user; detailed cutoff/hold contract recorded in core | Durable provider/notice/purge implementation and staging evidence. |
| Actual store products/base plans, bundle/package IDs, storefronts and store grace settings | Business + billing leads | Pending actual records/activation | Sandbox integration, signed release and paid production activation. |
| Compatible native/runtime versions and supported OS minima | Native lead | Pending first successful pinned builds | Physical feasibility and submission targets. |
| Apple/Google/Better Auth callbacks, Resend sender/relay registration and real support/policy/deletion HTTPS destinations | Identity + business leads | Pending environment-owned inputs | Real sign-in/mail/support and store submission. |
| Render/Neon/R2/GCP KMS identities, regions, least-privilege roles and separate staging/production projects | Platform lead | Architecture selected; actual provider setup pending | Real deployed storage, encryption and access tests. |
| Passkey/second-factor enrollment, recovery policy and independent identity review | Security + identity leads | Production requirement; implementation/evidence pending | Customer-account security sign-off. |
| Separately recoverable media source, retention/expiry, restore coverage and recovery time/data-loss targets | Platform + security leads | Pending measured design and drill | Durability claims and enabling removal for covered source classes. |
| Mandatory notice channel, delivery evidence, retry/hold escalation and incident contacts | Operations + privacy leads | Notice schedule specified; real delivery/owners pending | Automatic destructive retention jobs. |
| Legal seller, privacy contact, commercial/store agreements and signing access | Business owner + release lead | Pending owner-provided access/decisions | Signed distribution and publication. |
| Source-removal stop switch, rollback and incident/restore operators with backup owners | Release + operations leads | Contract specified; implementation/rehearsal pending | Production original removal and release. |
| Measured cost/funding plan for all four products, independent recovery and 90-day expired storage/holds | Business + platform leads | Price decisions confirmed; unit economics/funding approval pending | Paid production activation. |

<a id="delivery-status-evidence-record"></a>

### Evidence record

For every acceptance group record: commit/build, environment, pinned profile, device/OS, fixture, command or steps, expected result, observed result, evidence, reviewer and passed/failed/pending status. Keep mock, sandbox, physical-device, independent-review and production evidence separate. Re-run only checks affected by a change or unresolved failure. Update this file when new evidence exists; do not mark a contract as implemented because it is written here.

---

<a id="core-contract"></a>

## 4. Veil core engineering handoff

Use the companion HTML as the interaction reference. The sections below define the production implementation and its acceptance criteria. Run the portable prototype checks with the instructions in the packet.

For implementation priorities, read the [production review](#production-review). Use the [native design tokens](veil-design-tokens.json) and the [offline visual reference](veil-design-reference.html) for colors, type, chips, touch targets and motion. The review specifies how to validate missing storefront quotes, pending account erasure and verified-save feedback on each platform.

<a id="core-contract-production-technology-stack"></a>

### Production technology stack

**Veil’s V1 host is Render.** Run the FastAPI web service and Python background worker from one Docker image with separate start commands. Use a Render cron job to schedule maintenance. Keep the authoritative PostgreSQL database on Neon in a region close to Render, and keep upload bytes off Render. A Cloudflare Worker enforces the signed part length before streaming each part to private R2. Reads use short-lived R2 access. [FastAPI on Render](https://render.com/docs/deploy-fastapi) · [Background workers](https://render.com/docs/background-workers) · [Cron jobs](https://render.com/docs/cronjobs)

| Layer | V1 technology | Responsibility in Veil |
| --- | --- | --- |
| Mobile app | One React Native and TypeScript codebase, Expo development builds, React Navigation, Gesture Handler and Reanimated | Build Home, Add, Settings, sign-in, folders, the viewer and transfer feedback once. Produce separate signed iOS and Android builds from that code. |
| iOS capabilities under React Native | Maintained native packages first, with Swift extensions or modules where needed. Platform APIs include PhotoKit and PhotosPicker, document picker, background URLSession, AVFoundation/AVPlayer, PDFKit, Share Extension, Keychain and LocalAuthentication | Select and move original resources, capture privately, resume file transfers, play and seek media, receive shared items and enforce the local lock. |
| Android capabilities under React Native | Maintained native packages first, with Kotlin modules or services where needed. Platform APIs include Photo Picker and MediaStore, Storage Access Framework, CameraX, Media3, PdfRenderer, Android Keystore and BiometricPrompt | Handle content URI grants, source-removal consent, capture, playback, system sharing and local unlock. Use user-initiated data transfer jobs where supported and WorkManager for eligible deferred work. |
| Device database and cache | SQLite with SQLCipher through expo-sqlite, plus encrypted files in app-private storage | Keep account-scoped metadata, sync cursors and the preview index in the unlock-gated database. Keep a separate protected transfer journal with only opaque checkpoints available to authorized background jobs. Store the preview bytes separately as files. |
| Upload ingress | Cloudflare Workers streaming to Cloudflare R2 | FastAPI admits the transfer and controls multipart completion. The Worker enforces each authorized part length and forwards encrypted bytes to the private candidate object. |
| API | Python, FastAPI, Pydantic, Uvicorn, SQLAlchemy 2, psycopg and Alembic | Own device sessions, file and folder metadata, sync, quota reservations, upload grants, verification, entitlement decisions and account erasure. Publish the API contract through OpenAPI and generate TypeScript client types from it. |
| Primary database | Neon-managed PostgreSQL | FastAPI and the worker persist file metadata, folders, device sessions, quota reservations, purchase entitlements and jobs here. The mobile app reaches these records through FastAPI. Encrypted photos, videos and other file bytes live in R2. |
| Sign-in | Self-hosted Better Auth in a small Node.js service on Render, using its PostgreSQL adapter with Neon and its Expo integration in React Native | Handle six-digit email OTP, Sign in with Apple and Google. Use an immutable internal account ID linked to the verified auth subject. FastAPI validates signed access tokens and checks account ownership and live device sessions. |
| Media storage and encryption | Cloudflare R2 Standard, Boto3, Google Cloud KMS | Store encrypted originals and thumbnails under private, opaque object keys. Boto3 signs scoped S3-compatible requests. The upload part URL is available only to the Worker. KMS wraps a separate data key per object version. Use a reviewed streaming authenticated-encryption implementation with cross-platform seek and recovery tests before release. |
| Background jobs | Python worker on Render, PostgreSQL jobs and transactional outbox, Render cron | Claim jobs with time-limited leases and retry idempotently. Verify uploads, clear expired reservations, purge eligible trash, reconcile store purchases and send email and push events. Enqueue work in the same DB transaction as the change that triggered it. |
| Subscription billing | react-native-iap wrapping Apple StoreKit 2 and Google Play Billing Library | Use the stores’ purchase screens and localized prices. FastAPI verifies transactions directly with each store and maintains the account’s storage entitlement. |
| Email | Resend Email API | Better Auth creates and verifies sign-in codes. Its email OTP callback sends the code through Resend. The Python worker sends the one-time welcome email after verified account creation. |
| Push notifications | APNs on iOS and Firebase Cloud Messaging on Android | Deliver the account’s enabled transfer and storage alerts. Bind tokens to an account and device. Use generic text on the lock screen. |
| Builds, tests and operations | GitHub Actions, Xcode/TestFlight, Gradle/Play internal testing, pytest, React Native Testing Library, Maestro, Sentry with redaction | Test API and worker behavior against PostgreSQL, exercise mobile journeys, and verify native backgrounding, billing and Photos consent on devices. Monitor queue age, verification errors and billing reconciliation lag. Exclude file names, signed URLs, tokens, screenshots and session replay from telemetry. |

<a id="core-contract-how-the-mobile-code-fits-together"></a>

#### How the mobile code fits together

Use TypeScript for the screens, transitions, gestures and business rules shared across both stores. A maintained React Native package can already contain the iOS and Android implementations of an operation. For example, the same TypeScript billing button calls react-native-iap on both phones. The customer then sees the purchase sheet for their store. The same approach applies to the photo picker and biometric prompt. [React Native platform integration](https://reactnative.dev/docs/native-platform) · [React Native IAP](https://github.com/hyochan/react-native-iap) · [Expo LocalAuthentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/)

Write app-specific Swift or Kotlin only when a package cannot meet a tested Veil requirement. The first integration to test on both phones is **Move to Veil**. TypeScript displays the selection and progress, FastAPI confirms a verified cloud copy, and the device adapter asks its operating system to remove the exact authorized original. Test that operation, interrupted background uploads and incoming shares in real development builds. Keep any custom pieces behind small TypeScript interfaces so the screens stay shared. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)

<a id="core-contract-database-and-sign-in-costs"></a>

#### Database and sign-in costs

Neon’s Free plan is suitable for developing the file manifest. Its Launch plan meters compute and storage. Estimate production usage from active compute time, database size and restore history. Include the Render auth service, worker and Resend usage in the operating budget. Frequent queries from an idle job worker can keep Neon compute awake. Measure that traffic and back off idle polling before counting on scale-to-zero savings. R2 holds the encrypted photos and videos. PostgreSQL tracks each account’s byte usage and plan limit. [Neon pricing](https://neon.com/pricing) · [Scale to zero](https://neon.com/docs/introduction/scale-to-zero)

Veil’s sign-in service uses upstream Better Auth with the Expo and email OTP plugins. This provides a documented mobile session flow for the agreed sign-in screens. The team owns deployment, updates and email delivery for this small service. Keep FastAPI responsible for files, billing, quotas and device actions. Store auth tables and app tables in the same Neon database with separate access roles and migration ownership. [Better Auth for Expo](https://better-auth.com/docs/integrations/expo) · [PostgreSQL adapter](https://better-auth.com/docs/adapters/postgresql)

<a id="core-contract-what-veil-caches"></a>

#### What Veil caches

After unlock, Home shows the most recent protected catalogue for the current account and installation while FastAPI checks for changes. Commit the snapshot revision and its rows together. A snapshot can authoritatively contain zero active files. Clearing the catalogue or switching accounts returns the new session to an unknown count until an authorized response arrives. SQLite also remembers which parts of an upload the server has acknowledged, so an interrupted video can resume after reopening the app. Reconcile checkpoints with the server before resuming. Use SQLCipher in both native builds, verify encryption is active before writing private records, and protect the database key with the platform key store. [Expo SQLite and SQLCipher](https://docs.expo.dev/versions/latest/sdk/sqlite/#sqlcipher)

Keep recently viewed previews in a size-limited, account-scoped encrypted file cache. Evict the least recently used previews first and fetch them again on demand. Stream full videos on demand and limit temporary playback data. Exclude the cache from device backups and public photo indexing. Sign-out clears cached library listings and previews. Keep the upload queue and its protected sources separate so clearing previews or running low on cache space cannot discard a pending capture.

Launch without a Redis service. Neon holds authoritative file metadata, quota reservations, entitlements and durable jobs. Configure Better Auth’s database-backed rate limiter so sign-in instances share counters. Revisit Redis if measurements show that a shared workload, such as sign-in rate limiting, is putting sustained pressure on PostgreSQL. [Better Auth rate-limit storage](https://better-auth.com/docs/concepts/rate-limit#storage)

<a id="core-contract-direct-subscription-billing"></a>

#### Direct subscription billing

| | Apple | Google |
| --- | --- | --- |
| Mobile purchase | StoreKit 2 fetches products and starts the purchase with a backend-issued opaque UUID as `appAccountToken`. Send the signed transaction to FastAPI. | Play Billing fetches product and base-plan details, opens the selected offer and attaches an opaque account reference with `setObfuscatedAccountId`. Send the purchase token to FastAPI. |
| Server verification | Use Apple’s App Store Server Library for Python to verify signed data, the expected app and environment. Use the App Store Server API to reconcile the subscription. Bind its original transaction ID to one Veil account. | Use the Google Play Developer API and `purchases.subscriptionsv2.get` to check the package, purchase token, line items, expiry and subscription state. Track linked purchase tokens for plan replacements. Bind the purchase to one Veil account. |
| Renewals and recovery | Receive and verify App Store Server Notifications V2. Reconcile missed changes with the Server API. After durable fulfillment, finish the StoreKit transaction on the device. | Receive Real-time Developer Notifications through an authenticated Google Cloud Pub/Sub subscription. Fetch current purchase state from Google, grant a verified qualifying purchase, and acknowledge initial purchases that require it. Retry acknowledgment durably. |
| Restore on this platform | Read StoreKit’s current entitlements and observe transaction updates. An explicit Restore action can request an App Store sync before resubmitting verified transactions. | Call `queryPurchasesAsync` for subscriptions on reconnect or Restore. Send the returned tokens to FastAPI for verification. |

Map `100-monthly`, `100-yearly`, `200-monthly` and `200-yearly` to actual store records in configuration. The confirmed USD prices are $6.99/month, $49.99/year, $9.99/month and $69.99/year respectively. Apple uses four auto-renewable products in one subscription group, ranked by storage service level. Google uses a 100 GB and a 200 GB subscription, each with monthly and yearly base plans. Validate store environment, app/package, issuer and audience separately. Apple App Store Connect product IDs normally serve both sandbox and production; do not invent duplicate Apple sandbox products. Separate development apps/provider registrations and environment-specific credentials where the provider supports them. The mobile screen displays the exact selected store product's current localized quote.

Persist the verified event and entitlement update idempotently. Replayed callbacks cannot grant capacity twice. A new phone reads the signed-in account’s server entitlement even when it runs the other operating system. Store restore can reconcile a missing purchase on the originating platform. A purchase already bound to another Veil account must never transfer silently. Pending purchases preserve the file selection and grant no additional capacity. Enqueue the upload only after verified purchase success. A verified entitlement grants the **total** plan allowance. Renewal-off keeps access through the paid period. Effective paid expiry pauses new uploads and starts the separate 90-day cloud-library retention window below, with read/export until its deadline. Route **Manage subscription** using the billing store on that entitlement.

[Apple StoreKit 2](https://developer.apple.com/storekit/) · [Apple server library](https://github.com/apple/app-store-server-library-python) · [Apple server notifications](https://developer.apple.com/documentation/appstoreservernotifications/receiving-app-store-server-notifications) · [Google Play Billing](https://developer.android.com/google/play/billing/integrate) · [Google subscription lifecycle](https://developer.android.com/google/play/billing/lifecycle/subscriptions) · [Google RTDN](https://developer.android.com/google/play/billing/rtdn-reference)

<a id="core-contract-welcome-email-and-account-recovery"></a>

#### Welcome email and account recovery

On the first authenticated account bootstrap, FastAPI validates the Better Auth access token against the auth service’s published signing keys and checks its issuer, audience and expiry, and creates the Veil account and a welcome-email job in one database transaction. A unique welcome-event key per account prevents duplicate jobs across repeated sign-ins and devices. The worker uses the verified email address, a verified Resend sender domain and a stable Resend idempotency key for retries. Keep a durable delivery record. With an ambiguous send beyond Resend’s idempotency window, reconcile before sending again. Keep the subject and body discreet and omit library details. Register the sender with Apple’s private email relay for users who choose Hide My Email. [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Apple private email relay](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/)

For email sign-in, the Better Auth email OTP plugin generates and verifies the six-digit code. Use a server-side Resend credential scoped to sign-in email delivery. Configure Veil’s own Apple and Google OAuth credentials and mobile callbacks. The Expo client keeps its session in the device’s secure storage. **Forgot PIN** and **Forgot pattern** open a blank form. Reset requires fresh verification of the enrolled account on that installation. [Email OTP](https://better-auth.com/docs/plugins/email-otp) · [Apple](https://better-auth.com/docs/authentication/apple) · [Google](https://better-auth.com/docs/authentication/google) · [JWT verification](https://better-auth.com/docs/plugins/jwt)

<a id="core-contract-upload-verification-and-hosting"></a>

#### Upload, verification and hosting

1. The native transfer module reads all required resources, records their original lengths and integrity digests, and measures the required encrypted footprint. FastAPI authenticates the user and device, reserves capacity atomically in PostgreSQL and returns the resource identities and encryption profile. The unlocked native module retrieves the current attempt’s scoped resource keys over authenticated TLS and stages encrypted bytes for resumable transfer. Authenticated, authorized components receive only the key material required for their operation. Readable media and raw keys stay out of logs.
2. FastAPI issues short-lived, exact-length part grants for the upload Worker. The Worker streams admitted ciphertext to R2 using a server-only R2 URL issued by FastAPI for that part. FastAPI controls multipart completion. Apply the size limits in the transfer protocol below, and keep permanent object keys outside client write grants. [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [R2 multipart uploads](https://developers.cloudflare.com/r2/objects/multipart-objects/)
3. At upload completion FastAPI queues verification. The worker checks the exact staged version to be committed, the encrypted byte count and the recovered original’s length and integrity for every resource. A multipart ETag alone cannot establish original-byte integrity. On success, publish the immutable version and commit quota and sync changes once. Only then may a manual move request Photos removal. The account-recoverable key model also lets an authorized new device reopen that file after verified sign-in. [Cloud KMS envelope encryption](https://cloud.google.com/kms/docs/envelope-encryption)
4. Use separate staging and production credentials, private buckets and database environments. Keep store credentials, R2 signing credentials, KMS access and the Resend key in server-side configuration. Use the least-privileged service identity for each job, run migrations once per release, back up PostgreSQL, and test restoring database records and their matching encrypted objects together.

<a id="core-contract-product-contract"></a>

### Product contract

Veil is a private cloud home for selected photos, videos and files. For photos and videos, **Move to Veil** verifies the cloud copies before requesting the operating system’s permission to remove the matching Photos originals. A denied or failed removal is an incomplete move, not a successful privacy claim. For documents and other files, **Add to Veil** creates a cloud copy; the source remains in Files or its document provider for the user to remove manually.

The HTML prototype is an interaction reference. Accounts, device authentication, native photo/document access, storage transfers, deletion, native save/export and purchases are simulated. The browser can download the included sample assets after confirmation. Upload progress reaching 100% now enters a separate verification stage; verification can fail or succeed independently. These are implemented prototype states, not verification against real cloud storage. No real account, payment, cloud transfer, phone-file deletion, camera/microphone capture, OS share extension, server session revocation or encryption service is implemented by the HTML. The Video viewer review state contains a playable 68-second MP4 to exercise the idle threshold. It also includes a valid playable WAV sample; wider format support is the native implementation contract below.

Open **Review prototype states** outside the phone to open a sample photo or video directly, or inspect welcome, populated Home, interrupted/offline transfers, verification failure, source-removal denial, unavailable pricing and purchase approval. The connection control models Wi-Fi, cellular and offline conditions. Choosing a starting state resets the sample session. Restart sample app and Approve sample purchase exercise the store and app lifecycle from outside the phone.

<a id="core-contract-v1-scope"></a>

#### V1 scope

- Home with All, Photos, Videos and Files filters; contextual empty-state Add, persistent bottom Add and transfer status.
- Original-quality photo/video storage, generic file storage, native media/audio playback, supported PDF/text previews, filename search, date filtering, rename, folders and deliberate export. There is no Favorites feature or heart action.
- Add opens **Photos & videos**, **Files** and **Camera**. The system media picker starts with nothing selected and accepts a mixed batch in one visit. The Files picker is separate. Camera opens capture. Manual media moves ask to remove eligible originals only after verification. File imports and captures use copy intent.
- Optional permission-scoped automatic backup applies to photos and videos only and never removes originals.
- Email-code, Apple and Google account entry; no separate app/vault password or recovery-code onboarding.
- Neutral app locking with a choice of 6-digit PIN or 3×3 pattern and an optional biometric shortcut when available on the device. Light appearance is the default; Dark and System follow the saved preference. Six named accent palettes personalize the interface in either theme. Color is not an authentication or concealment guarantee.
- 100 GB monthly/yearly is the initial offer. Show the 200 GB monthly/yearly pair contextually when 100 GB is full or the selected batch cannot fit 100 GB but can fit 200 GB, including an initial mixed selection. Keep one capacity visible at a time. Entitlement restoration, external store management and the 90-day expired-paid-library policy remain supported.
- Recently deleted, permanent deletion, verified account-deletion requests, an in-app Help page, separate Privacy and Terms of service pages, and opt-in, private notifications.

The prototype supports camera and incoming-share scenarios. Share in the photo and video viewer passes a copy to the system share sheet on supported browsers. Recipient accounts inside Veil, public links, duplicate finding and referrals remain outside this prototype.

<a id="core-contract-implemented-completion-pass"></a>

#### Implemented completion pass

The completed prototype includes account-scoped in-memory state, pickers with nothing selected initially, separate uploading/verifying/integrity-failure states, verification retry, and photo/video source cleanup gated on verified completion. Generic-file imports have copy semantics and no source-cleanup stage. Browser-modeled Recently Deleted records expire after 30 days and release retained quota. Checkout uses the four confirmed products listed in the pricing section, with the 200 GB pair shown only at its contextual eligibility gate. It includes price loading, errors, cancellation, pending approval and success. Immediate purchase success resumes the selected operation once. The [checkout walkthrough](#core-contract-evidence-at-the-time-of-handoff) covers deferred approval and lock in the demo session. Abandoning a picker clears its deferred purchase intent; a manual move is queued before automatic backup so it retains its source-removal intent. The HTML uses fixture amounts. Configure launch prices in the store and use its localized product response in every production price label.

Automated regression checks cover gallery navigation, playback, transfers, verification, billing, lock and recovery, supported files, devices, sharing, notifications and camera staging. The same-account walkthrough backs up multiple sample originals, removes one after confirmation, locks the app and recovers the account. It checks the cloud records, selected original and used bytes at each step. The design checker reports current contrast measurements for all six light/dark palettes; use its current output and the native review targets rather than a historical minimum. File checks cover source separation, verified copies with Files originals retained, safe preview markup, exact sample exports, confirmation, quota/trash, duplicate prevention, purchase resume, playback preservation and removal of favorite controls. These use a simulated DOM. Browser layout, real touch-device behavior, operating-system services, cryptography, object storage and store billing remain unvalidated production boundaries.

<a id="core-contract-navigation-and-copy-contract"></a>

### Navigation and copy contract

Bottom navigation is **Home · Add · Settings**. Add opens **Import files** directly. The same action inside a folder opens **Import to** followed by the folder name. Both offer three device sources. **Photos & videos** opens one native multi-select picker for both media types. **Files** opens the document picker and **Camera** opens capture and review. Each new picker starts with an empty selection. The Home header shows Veil once. Its **Folders** link opens the dedicated Folders page. Keep this entry available on empty Home, on filtered results and during an import.

After the account catalogue confirms zero active files, empty Home shows decorative photo, video and file icons, “No files yet” and **Add photos, videos or files**. Home displays unfiled items with **Search all files**, Gallery options and the labeled All, Photos, Videos and Files filters. Folder names and icons appear in the dedicated Folders directory. If every item is filed, keep search available and show “No files on Home” with the Add action. An account containing only empty folders keeps the initial empty Home. Dates and types narrow the unfiled list. A typed filename query searches Home and every folder, respects the active type and date filters, and labels each result with its location. Clearing search returns to the root. Keep focus, the caret and scroll position stable as transfers update. Clear transient searches when locking or switching accounts. Gallery options controls date and grid size. The Files list uses the date option.

Settings has one title and a Back button to Home. Show the signed-in address and actual sign-in method. Immediately below them, put App lock and Signed-in devices. Storage contains Plan & storage, On-device storage and Recently deleted. Preferences contains Photo backup, Notifications and Appearance. Help, Privacy and Terms of service each have their own destination. Sign out and Delete account are last. Use the destructive color for Delete account. Home retains its existing Folders and lock shortcuts. Folders and each folder keep their own heading and Back control.

Use **Move to Veil** for manual photo/video imports that include source-removal intent. Use **Add to Veil** for generic files and state that the source stays in Files. Use **Back up** for automatic photo/video copies that leave originals in Photos. If a selected original already has a verified, matching backup from this account and device, label it **Original still in Photos**. **Remove from Photos** asks for confirmation and uses the existing cloud copy. **Where copies may remain** explains other backups, Recently Deleted and iCloud Photos at the decision point. The viewer, file options and multi-select bar use **Trash** for recoverable removal. **Move to trash?** explains that items can be restored from Recently deleted for 30 days. **Delete permanently** belongs to the final removal step. **Share** opens the system recipient chooser for a copy. If system sharing is unavailable, offer **Download**. The document’s More sheet and an unsupported preview also offer **Download**. The **Download a copy?** confirmation explains that the copy can be opened outside Veil’s app lock. Start the device download only on confirmation, using the current filename and original bytes. Cancel keeps the viewer open. Viewing never exports a file. Do not call a move complete while original removal is unresolved.

File, media and folder menus slide up from the bottom. Import sources and eligible destination folders use the same presentation. Use a single sheet surface with transparent rows, left-aligned icons and labels, and divider lines between adjoining rows. Trash and Delete folder use the danger text color. Menu entrance takes 240 ms and exit takes 160 ms. Reduced Motion presents the final state immediately.

The navigation path is **Home → Folders → individual folder**. The Folders page has a Back button, its own title and a compact grid of folder icons. Center the current item count inside the folder shape and place the name underneath. Count each live item assigned to that folder once, including photos, videos and documents. Pending imports and Recently deleted items are excluded. The entire icon and name share one focusable target. Announce the full name and exact count together. Show the exact count through 9,999 and abbreviate larger numbers visually. An empty directory shows “No folders yet” and one New folder action. In a populated directory the plus button creates a folder. An individual folder has its own title, options and files. Its viewer swipes within that folder and closes back to the same grid. Back from the folder restores the directory position and focus. Back from the directory restores Home’s search, filters and scroll position. The bottom Home tab returns directly to Home. Keep a folder’s active import feedback in that folder. Create a folder in the directory or while choosing a move destination. Show **Folder options → Move files from Home** when unfiled items are available. It opens the existing Home gallery in selection mode. Start on All with a clear search, an empty selection and a selection circle on every tile. A tap selects or deselects a photo, video or document. Keep selections across type filters and **Search Home**, which searches only unfiled items during this task. The header shows **Home** and **Cancel**. The fixed bottom bar shows the selected count and **Move to** followed by the originating folder name. Enable the button after the first selection. Confirm once to move the items and return to the folder. Cancel or native Back (Escape in the prototype) returns to the folder and discards the picks. Preserve the previous browsing filters and scroll positions. If files have since left Home, keep the eligible picks for review before moving anything. If the destination was deleted, ask the user to choose a folder. A lock clears the selection and destination. From ordinary Home, a user can select files and choose **Move to folder** to pick or create a destination. Folders are one level deep in V1.

Each file has one nullable, account-scoped folder ID. Home is the root and uses a null ID. **Move to folder** lists only folders that can receive at least one selected file. Omit a destination that already contains the entire selection. When folders are available, the header plus creates a folder. When none are available, show a New folder button. Offer a separate **Move to Home** action when the selection includes a filed item. Changing location edits metadata, preserves the file ID and bytes, and leaves quota unchanged. Add from a folder captures that destination when the picker opens. Picker, camera, retry, approved purchase and verification carry the ID through completion. Automatic backups and inbound system shares start at Home. Removing an already verified original from the phone preserves its existing cloud folder. Renaming a folder updates its display name. Delete is available only for an empty folder with no pending imports. Trash retains the file’s previous location. Restore goes back there. If that folder has since been deleted, ask before restoring to Home.

<a id="core-contract-settings-implementation-and-native-acceptance"></a>

### Settings implementation and native acceptance

| Flow | Production behavior |
| --- | --- |
| Photo backup | Scope the preference, mobile-data choice, pending jobs and last successful time to the account and installation. Re-read permission on foreground and before background source access. Track denied, empty-limited and usable access separately. First-time cancellation leaves backup off. Revocation of a formerly usable grant leaves the preference visible with an actionable status. A verified complete automatic batch advances the last-success time. Manual transfers and failed or partially verified batches cannot advance it. |
| Billing | Use the storefront’s localized quote for the exact product everywhere, including over-quota copy and checkout disclosures. If retrieval fails, show Price unavailable and Retry. The paid allowance comes from the existing server entitlement. On effective expiry, show used capacity, Uploads paused and the exact 90-day retention deadline, with Renew and Download files available; store Restore remains secondary. |
| App lock | Require proof bound to the account, device, current session, intended change and expiry. Cancellation, unavailability or authentication failure leaves the previous methods active. If a Veil PIN or pattern is set, protect changing it or adding biometrics with that credential. Use platform authentication and protected key material. |
| Account deletion | Both paths require proof and one explicit final action. Persist the request before returning acceptance, terminate access, revoke sessions and grants, and block an overlapping sign-in from restoring the library. Repeat submissions return the same receipt. Use the owner-approved schedule for primary erasure and backup expiry, show it at confirmation, and show completion only after the documented milestone. Both Google Play and Apple subscribers can open the billing store independently. |
| View and input | Use the system font, 16/22 row titles, 14/20 details, the chosen accent for enabled switches, and the existing light and dark tokens. Each switch is one accessible full-row target, at least 44 × 44 pt on iOS or 48 × 48 dp on Android. Preserve focus, scroll and expanded storage details across transfer updates. Read long policies on a page, with a full-height reader if opened over checkout. |
| Public pages and support | The HTML includes offline `#delete-account`, `#privacy` and `#terms` entry points. For release, map equivalent public HTTPS routes on the owner’s domain to approved copy and the verified account service. The user can contact support without a configured mail client. Return a ticket only after durable delivery and present a way to retry without losing the draft. |

Test first-time denial and zero picks, revocation during verification, manual cellular imports, a full account without a store quote, expired proof and double submission. Verify correct-device return, remote revocation, screen-reader focus and actual staged bytes on iOS and Android. StoreKit, Play Billing, email/provider verification, support delivery and asynchronous erasure are modeled in the HTML. Run those native and staging checks before release. [Google Play media permissions](https://support.google.com/googleplay/android-developer/answer/16558241) · [Apple account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion) · [Google Play account deletion](https://support.google.com/googleplay/android-developer/answer/13327111)

<a id="core-contract-screen-and-acceptance-matrix"></a>

### Screen and acceptance matrix

| Screen/state | Required behavior | Acceptance criteria |
| --- | --- | --- |
| Welcome | One selected photo travels through three automatic scenes | Show selection, verification of the cloud original, then the choice to keep or remove the Photos copy. Keep Create an account and Sign in in the same place. Reduced Motion allows manual navigation with static scenes. |
| Account entry | Email, Apple or Google | No extra vault-password screen; wrong/expired email code and provider cancellation return clear recoverable errors; no payment or instructional footer in signup |
| Signed-in launch and return | Protect private content until the local unlock or verified sign-in succeeds | A normal cold launch opens Home after the configured PIN, pattern, device authentication or verified sign-in fallback succeeds. Returning from the background can resume the same account’s protected view after unlock. An authorized incoming share opens its review and a valid notification opens its target. An invalid target falls back to Home. |
| Home before the first successful catalogue read | Online shows **Loading your files…**. Offline shows **Connect to load your files** and **Retry**. | Retry and reconnect both request the current account’s catalogue. A cold read interrupted by lock, revocation or account switch must never reveal previous names. Keep queued work intact. |
| Confirmed empty Home | **No files yet** and **Add photos, videos or files** | A successful new-account creation can include an authoritative empty catalogue. A partial page, a filtered view and a request error cannot establish account-wide emptiness. Show the last successful snapshot while offline. Contextual Add and bottom Add open the same source sheet. |
| Populated Home | Default organization and cross-folder search | Show unfiled items and one Folders link in the Home header. An explicit filename search finds matching items regardless of their location. Search results identify the folder or Home. |
| Add | Import from Photos & videos, Files or Camera | Choose a photo and video in one visit and submit one batch. Files selects documents separately. Camera opens capture and review. A manual move can request removal of each eligible Photos original only after verification. Preserve the selection across plan and quota checks. |
| Transfer | Current uploads, pause/cancel and contextual recovery | Completed/cancelled rows clear on dismissal or a new batch; pending, failed and incomplete source-removal tasks remain actionable. Uploading, verifying, integrity failure, offline/Wi-Fi waiting, insufficient space and source-removal denial are distinct; verification retry is recoverable and no original is removed prematurely |
| Verified save | **Saved to Veil**, checkmark and one polite status announcement. | Bind success ink and surface to the theme’s semantic success tokens, including when the accent is rose. Show it after integrity verification. Claim a completed move only after confirmed OS removal. |
| Photo viewer | Tap to toggle the toolbar. Swipe horizontally to browse. | Share, Move to folder and Trash are the three bottom actions. More opens a bottom sheet containing only About. About shows name, type, size, date added and the file’s current location. Pinch and double-tap zoom, with bounded panning. |
| Video viewer | Tap the picture to toggle actions and swipe between items | Playback and seeking have their own controls. About includes duration. Foreground playback keeps the viewer active. Pausing or finishing starts a fresh one-minute idle window. Leaving the app immediately conceals the viewer and pauses playback. Status refreshes preserve the current position. |
| File viewer | Read supported documents inline and download originals on request | The More sheet lists Rename, Move to folder, Download, Details and Trash. An unsupported preview offers Download. Confirm before creating an outside copy. Keep active document content inert. |
| Folders | Open from the Home header | Show compact folder icons with the item count inside and name underneath, Back to Home and one New folder action. The Home search and gallery controls belong to Home. |
| Folder detail | Open from the Folders directory | Show the name, Back to Folders, Folder options and the folder’s files. Add saves to this folder. Closing a viewer returns to the same grid. |
| Move files | Use Move files from Home in Folder options, or Move to folder in a viewer, a document’s More menu or a selection | A folder-initiated move opens the Home grid with one-tap multiselect and a preset destination. Confirm or cancel back to the folder. Moving between locations preserves file identities and stored bytes. The ordinary move picker can create a new destination. About or Details shows the current location. |
| Settings | Device access, cloud and local storage, preferences, Help and account actions | Access comes first. Back returns to the invoking page. Help, Privacy and Terms of service open independently. Full-row switches announce their label and state once. Only enabled notifications expose category choices. |
| Plan | Purchased allowance, usage and monthly/yearly offers | Unsubscribed says Choose, expired says Renew; selecting a product changes no entitlement; confirmed purchase/restore applies its exact tier/cadence. When 100 GB is full or the batch cannot fit it, offer the 200 GB monthly/yearly pair at localized prices if the batch fits; at 200 GB offer cleanup, with no higher tier |
| Recently Deleted | Restore or explicitly delete retained cloud files of any type | Retained bytes count toward quota; restoring does not add bytes; only confirmed permanent deletion/retention expiry frees them |
| Account deletion | Verify the same account, then confirm permanent deletion once | An expired or failed proof cannot submit a request. In-app and public web entry points use the same idempotent erasure service. Acceptance closes access and shows **Account deletion started**. A subscriber can open the original billing store at the confirmation. |

<a id="core-contract-transfer-and-sync-protocol"></a>

### Transfer and sync protocol

**Network use.** A manual move or add, camera capture and incoming share can upload over Wi-Fi or cellular. Automatic backup is off by default. Open **Settings → Photo backup**. First-time enablement requires usable photo access. A cancelled or empty initial selection leaves backup off. Enabling backup reveals **Manage photo access** and **Use mobile data for backup**, initially off. In a mixed queue, prioritize explicit work and park only automatic jobs on cellular when mobile data for backup is off. An explicitly selected matching asset already queued for automatic backup reuses the transfer, verified progress and reservation. Source removal still requires that selection and verification. Losing all connectivity pauses transfers until reconnection. Turning backup off stops remaining automatic work and preserves explicit requests.

Transfers is a current-status view, not upload history. The prototype clears completed/cancelled entries when the view is dismissed, a new manual batch begins, navigation leaves the session, or an account is saved for switching. Opening Transfers also omits completed rows from an earlier viewing session. Current visible batch results may remain until dismissal. Failed or active tasks and verified media whose source removal is unresolved remain available for recovery. Clearing this view does not delete cloud items, change used bytes, or discard file-copy confirmations. Production should keep any internal transfer journal needed for idempotency and cleanup separate from this temporary display list.

Persist opaque transfer checkpoints in the protected journal and pending selections in the account’s unlock-gated database. Keep native Photos identifiers, document-provider handles and OS grants on the originating device. Send opaque source/version references scoped to the account, device and source kind. Use these references to recognize the same source across requests. Give each new selection its own operation ID and reuse that ID for retries of the same request.

1. Read the user-authorized original and obtain its byte size and integrity digest. Preserve original bytes and format. Create a small browsing thumbnail independently where supported; use a file-type icon otherwise. Stream large documents and media rather than loading the whole file into memory.
2. Submit the manual selection as one batch with a stable operation ID and each item’s source/version, component manifest and `move`, `copy` or `backup` intent. Derive the account and device from the session. Generic Files imports use `copy`. Automatic backup submits photos/videos individually.
3. Reuse matching active transfers or live verified files, record any explicit move intent, and reserve the new items together in one transaction. The rule is `used_bytes + reserved_bytes + incoming_stored_bytes <= quota_bytes`, where the incoming total covers only newly admitted items. Return a specific quota/entitlement failure before transferring or deleting anything.
4. Request exact-length part grants and stream ciphertext through the upload Worker. Persist acknowledged part identifiers and retry only missing parts.
5. At 100% uploaded, enter **Verifying**, not Complete. The API validates the actual object length, checksum/integrity record and ownership. It finalizes an immutable object/version and commits actual usage exactly once. Integrity failure keeps the source original and offers retry. A client “done” message or expired signed URL is insufficient evidence.
6. For a manual photo/video move, the native client rechecks the Photos asset/version and requests native deletion permission only after the committed cloud verification. Mark source removal complete only after the OS reports success. If the source changed, permission was denied or deletion failed, keep the cloud copy and show **Finish moving**. Retrying cleanup must not upload or charge the same bytes again.
7. A verified generic-file copy is **Added to Veil**. Do not request automatic deletion, mark it moved or promise that the document provider’s original is gone. Tell the user that the source remains in Files and can be removed manually.
8. For automatic photo/video backup, never remove the source original. Completion applies only to the permitted discovery scope and verified transfers.

Cancellation of an uncommitted attempt releases its reservation and schedules staging/multipart cleanup. If commit wins the race, return the committed file ID and tell the user that the cloud copy remains. Cancellation keeps the source intact.

Enforce admitted upload sizes at the Cloudflare upload Worker described under the production API contracts. Authorize by account, transfer, attempt, part, byte length and expiry. Plain presigned URLs can be reused until expiry. Finalization must protect the committed object from replacement through an earlier upload URL; verify actual sizes and clean abandoned staging data.

When removing a previously backed-up original, recheck the active session, account, originating device, native asset identifier, resource revision and verification result at confirmation and on retry. Request native removal only for the matching selected IDs. An original-only operation needs no new upload reservation. In a mixed selection, reserve and upload only the new files. Preserve the verified cloud records and show **Finish moving** after denied removal. Only an explicit retry can request removal again, including after a fresh sign-in.

Account synchronization uses a server change cursor, tombstones and monotonic revisions. Each file syncs one nullable folder ID. A location change preserves the underlying object and its quota entry. A new device retrieves verified cloud records only; it does not inherit another phone’s asset identifiers, source-removal permissions or unfinished local work.

Incoming system shares always copy; only the explicit manual Photos move requests original removal. Camera captures never create a Photos-library original. Native document integration must respect security-scoped URLs and coordinated reads on iOS, and content-URI grants on Android; persist access only where the provider/platform permits it. A revoked grant, unavailable provider or changed file is a recoverable transfer state. Export uses explicit native save/create-document destinations after confirmation. Treat document import as copying, even where a provider happens to allow deletion; V1 makes no generic source-deletion request or guarantee.

<a id="core-contract-privacy-boundaries"></a>

#### Privacy boundaries

- Removing from Photos may propagate through iCloud Photos. Recently Deleted can retain recoverable originals. Existing Google Photos or other-app copies are not silently removed by Veil.
- Adding from Files leaves the source and any document-provider copies intact. Native document access is scoped to the selected items, not permission to scan or clear the device.
- Use device authentication when opening/returning to private content. Conceal app-switcher snapshots before backgrounding; stop rendering protected content while locked.
- Playback, preview and download caches and thumbnails stay in protected app storage. No indexing into the public gallery or sensitive thumbnails/filenames in notifications, diagnostics or analytics. Preview only supported passive PDF/text content through a constrained renderer; never run scripts, executables, macros or active file content.
- **Download** creates a device copy outside Veil’s app lock. Show this consequence before handing the original to the system destination. Opening a file keeps it inside the viewer.
- Someone able to satisfy the available device authentication or account sign-in can potentially access that account. Do not promise protection against every person using an already authenticated device.

<a id="core-contract-account-and-encryption-architecture"></a>

### Account and encryption architecture

**V1 uses account-recoverable encrypted storage.** This matches the agreed flow in which email, Apple or Google sign-in restores access without an additional user-held vault password.

<a id="core-contract-cloud-account-security-and-recovery-gate"></a>

#### Cloud account security and recovery gate

The local PIN, pattern and biometrics protect this installation; they do not strengthen email ownership or an OAuth account on a replacement phone. Before public customer media, independently review account takeover, credential linking, new-device bootstrap, loss of the only device and recovery abuse as separate scenarios. Offer an enrollable phishing-resistant passkey or maintained second-factor option in production account security, with a reviewed recovery path; the current browser signup demonstrates OTP/OAuth only. Strong-factor enrollment and its real-provider recovery evidence remain pending, rather than implied by the local lock screen.

Require fresh proof of the existing account before adding/removing a sign-in method or changing recovery details. Do not link libraries by matching email alone. Rate-limit code issuance and verification by account and abuse source, expire one-use challenges, bound attempts, avoid account-enumerating errors and prohibit fixed production OTPs. Keep refresh credentials in platform secure storage, rotate/revoke them appropriately and revalidate live device sessions server-side. A recovered identity must not revive an erased library. Provide discreet new-device/security-change alerts and a path to inspect and revoke sessions. Service staff cannot bypass identity proof to release a library; restrict exceptional support actions, require independent authorization and audit opaque references.

Test compromised mailbox/provider assumptions explicitly. A recovery path that falls back to mailbox control can reduce the protection of a stronger factor; disclose the actual boundary and obtain security review instead of promising account-takeover resistance that recovery does not provide. Protect provider callbacks with exact redirect registration, state/nonce/PKCE as applicable. Verify expired/replayed/cancelled challenges, phishing-resistant enrollment/recovery, lost device, multiple accounts with similar addresses and deletion followed by fresh signup against the real provider sandbox.

Use TLS, a private R2 bucket with provider encryption at rest, and application object encryption under independent data-encryption keys. Google Cloud KMS wraps those keys. Authorized services unwrap them for verified account access or a scoped verification job. Use a vetted authenticated encryption implementation and a reviewed chunk/segment format for seekable video; do not design cryptographic primitives in the app.

The service can recover the data keys in this model. Authorized service infrastructure therefore has decryption capability. Describe the product as **encrypted cloud storage**, not “zero access”, “only you hold the keys” or provider-blind end-to-end encryption. Do not store plaintext data keys in account rows, analytics or logs.

Passwordless end-to-end encryption is a different architecture. It needs audited device-key provisioning, trusted-device/passkey or recovery arrangements and explicit lost-device behavior. Email OTP/OAuth alone does not supply those properties. Choosing that architecture later is a deliberate security redesign, not a wording change.

The prototype now isolates its in-memory account collections and settings during account switching. Production must enforce the same boundary independently: Better Auth supplies the account identity. The API verifies tokens and authorizes every object, folder, upload, quota and deletion operation by account ID. Key local state and caches by account; signing in to another account must never expose the previous account’s files. Sign-out revokes/clears local access, pauses transfers and prevents queued source-removal actions from running outside their authenticated account.

<a id="core-contract-billing-quota-and-retention"></a>

### Billing, quota and retention

| Item | V1 rule |
| --- | --- |
| Allowance | Purchased product: decimal 100 GB = 100,000,000,000 bytes or 200 GB = 200,000,000,000 bytes; retained capacity rather than a monthly upload allowance. Selecting an offer does not change the purchased allowance |
| Counted usage | Count verified originals, browsing derivatives and retained Recently Deleted objects once per file. Folder changes preserve the existing charge. |
| Active transfers | Reserve their expected stored bytes and reconcile against actual finalized objects; release cancelled/expired reservations |
| Price | Confirmed USD catalogue: 100 GB $6.99/month or $49.99/year; contextual 200 GB $9.99/month or $69.99/year. Production uses the matching store product’s localized amount, currency and cadence |
| Unavailable product/price | Display a recoverable loading/error state. Hide stale numeric prices across the full-storage notice, plan summary and checkout. Keep cleanup and retry available. Only enable purchase after the selected store product has a valid localized price. |
| Purchase success | Backend-verified store entitlement enables storage; a client callback alone does not grant a paid plan |
| Failed/cancelled purchase | Preserve selection; do not claim “no charge” without confirmed transaction status |
| Pending purchase | Preserve the selected import in protected local storage across dismissal, lock and restart. Grant capacity only after verified approval. Bind resumption to the initiating account and device. Explicitly cancelling the import clears the local intent and leaves store reconciliation active. |
| Manage subscription | The billing store recorded on the entitlement determines the management link, including when the user changes phones. Opening it leaves the entitlement intact. Reconcile the purchase status when the user returns. |
| Restore subscription | Show only in Plan when no active plan is recognized. Reconcile the store-owned SKU, including capacity and billing cadence, rather than the highlighted offer; do not restart renewal or renew an expired plan implicitly |
| Expired plan | New/resumed uploads pause at effective paid expiry. Authenticated read/export and deletion remain available during the 90-day cloud-library retention window. Renewal effective before the deadline cancels automatic erasure. The deadline, notices, reconciliation and purge hold rules below govern cloud access and erasure. |
| Recently Deleted | Retain for 30 days. The prototype now expires modeled records and releases retained quota; production still needs authoritative server-time expiry and storage-deletion jobs |
| Account deletion | After fresh verification and server acceptance, close access and show Account deletion started. Track primary erasure and backup expiry separately. Show completion only for the verified milestone. Store subscription renewal remains separately managed. |

<a id="core-contract-ninety-days-after-effective-paid-expiry"></a>

#### Ninety days after effective paid expiry

This is the owner's confirmed V1 policy. **E** is the verified UTC instant paid entitlement actually ends after its paid-through period and any store-granted grace. Persist `effective_expired_at = E`, `retention_deadline = E + 90 × 24 hours`, the governing store evidence and a policy version. Renewal-off, an unapproved purchase, an unverified callback and a temporary client network failure do not establish E. A hold blocks writes according to verified store state; only verified loss of paid access starts the retention clock. Reconcile all purchase records so an active entitlement cannot be overridden by another expired record.

| Time/state | Required behavior |
| --- | --- |
| Before E, including verified store grace | Continue the allowance and access authorized by the store. Cancellation alone does not delete data. |
| E through just before the deadline | Pause new/resumed uploads; keep authenticated read, download/export and deletion. Display the exact deadline after unlock, with Renew and Download files. Preserve pending local sources. |
| Notices | Queue a discreet transactional notice at expiry and at 30, 7 and 1 days before the deadline; deduplicate by account, policy version, deadline and notice stage. Show the exact deadline in the unlocked app. Record actual delivery/retry status. These required notices are independent of optional OS notification permission and optional transfer alerts. A fixture event proves no email delivery. |
| Renewal effective before the deadline | Reconcile verified current store state and atomically cancel the pending purge/notice schedule. A late webhook for a timely renewal must still prevent erasure. A later genuine expiry starts a new window from its new E. |
| At the deadline | Reconcile the current store state, notice history and library revision while serializing with renewal and the purge job. Block new cloud-read/key grants and record the content-retention cutoff. Queue erasure only when the required advance notices and reconciliation gates passed. Show Erasure scheduled or a factual review status until physical work is verified. |
| Missing/late notice or unavailable store verification | Hold automatic destructive work, retry and alert the operator. A notice failure never silently shortens the promised warning; an offline client cannot authorize purge. Record the hold, revised communication and approved safe retry. Do not claim deletion while held. |
| Erasure execution | Delete cloud originals, derivatives and wrapped keys through idempotent jobs, invalidate future grants, append sync/deletion tombstones, and verify cleanup. Distinguish access blocked, primary cloud data deleted and backup-retention expiry. Already issued bounded read requests and independent exported copies have their documented limits. |

The 90 days are a retention deadline, not a claim of instantaneous physical deletion. The safety holds above may delay physical erasure and its funding must be budgeted. A purchase arriving after the deadline cannot automatically resurrect retired content or prove that a pending purge was cancelled; reconcile the exact library/job state and give accurate recovery outcomes. Retain only the minimal account/billing/audit records justified by the disclosed policy. Explicit account deletion uses its own fresh-proof flow and does not wait 90 days. An existing 30-day Trash deadline may remove a trashed item earlier; renewing a plan never restores an already purged item.

**Sole local originals.** The cloud-expiry worker must not silently erase a protected camera capture or other pending local sole source. Cache clearing, sign-out, payment expiry and a server content-retention event preserve owner-bound pending ciphertext for verified same-account return, explicit export or explicit discard. A separately confirmed account-deletion flow may erase local data only after its actual scope and consequence are disclosed and the installation verifies that outcome. A lost, uninstalled or physically erased phone can still lose an unverified local capture; never promise cloud recovery before commit.

**Acceptance.** Test every notice stage, missing delivery, offline store reconciliation, grace and hold transitions, duplicate/out-of-order webhooks, refund/revocation effective dates, two stores, renewal immediately before/at/after the deadline, worker lease loss, purge-vs-renew races, a clock-skewed phone and restore after erasure. Use the server clock and verified effective dates. Run controlled staging time advancement without waiting 90 days, plus real store sandbox reconciliation. Keep a failing or unknown destructive gate pending; simulated clocks are contract evidence only.

<a id="core-contract-service-boundaries-and-data-records"></a>

### Service boundaries and data records

| Boundary under `/v1` | Minimum contract |
| --- | --- |
| `POST /uploads` | Admit a selection atomically. Return the transfer or verified file and next action for each item. |
| `POST /uploads/{id}/attempts` · `POST /uploads/{id}/keys` · `POST /uploads/{id}/parts` | Re-admit an eligible failed or expired transfer. Authorize resource keys and exact-length Worker grants separately for the live attempt and session. |
| `POST /uploads/{id}/complete` | Begin or resume the verification job and return its status. The worker finalizes the verified version, byte ledger and sync change once. |
| `DELETE /uploads/{id}` | Cancel the specified pending attempt once. Return the committed file ID if it already finished. |
| `GET /sync?cursor=...` | Account-scoped changes, revisions, tombstones and continuation cursor |
| `GET /files/{id}/access` | Enforce account ownership/session and issue short-lived read access/key material according to the selected encryption model; return validated content type and preview capability, with safe disposition for unsupported types |
| File trash/restore/permanent-delete endpoints | Idempotent account-scoped state changes and accurate quota effects |
| Folder endpoints | Create, rename or delete an empty folder. An atomic file-location update moves one or more files and records sync revisions. |
| `POST /billing/apple/verify` and `POST /billing/google/verify` | Authenticate the account and device, verify store evidence, reconcile the store product and return the resulting entitlement. Use these routes for checkout and restore. |
| `POST /webhooks/apple/subscriptions` and `POST /webhooks/google/play` | Authenticate the Apple signed event or Google Pub/Sub push, persist it durably, and reconcile the current entitlement idempotently. |
| `POST /account/bootstrap` | Verify the Better Auth identity and register the device session. A first-time account creates one welcome-email outbox event. |
| Account-delete endpoint | Require recent identity verification; revoke access and enqueue tracked erasure |

Core records: accounts; devices/sessions; files and object versions; protected metadata; opaque source/version links scoped to account, device and source kind; transfers/parts; quota ledger/reservations; folders and one nullable folder ID on each file; entitlement events; sync changes/tombstones; deletion jobs. File metadata includes media/file kind, validated MIME type, byte size and preview capability. Keep native identifiers and document-access handles on the originating device. Document imports have no source-removal task. Keep operational byte counts available to the service while protecting sensitive content and filenames. Retain a minimal idempotent audit trail without file payloads or secrets. Quota, trash, account isolation and sync apply equally to all file types.

<a id="core-contract-plan-and-legal-interface-updates"></a>

### Plan and legal interface updates

Plan & storage opens with used capacity and the current subscription for a paid customer. Show the paid plan once, with the owning store’s management action. Expose billing-period changes as a separate choice. A new or expired customer sees available billing periods for their capacity. It never lists 100 GB and 200 GB as simultaneous offers. When 100 GB is full or a selected batch cannot fit it, a contextual 200 GB offer can appear. For a batch with new uploads, preflight the entire billable footprint against the specific plan being offered before opening checkout. Offer 200 GB when the verified current usage, reservations and new selection cannot fit 100 GB but can fit 200 GB, or when a full 100 GB account asks to upgrade. A new account with an initial selection between the two capacities can receive that same contextual offer. If the eligible offer still cannot fit the batch, keep the selection and offer to reduce it or free space. Recheck admission after purchase because another device may have consumed space. That screen presents only the 200 GB capacity, with monthly and yearly choices and their current store prices. A purchased 200 GB remains visible as the current plan with its actual cadence. Single-offer cards are informational; billing selectors and purchase buttons are the interactive controls. Selection and checkout handlers enforce the same upgrade gate, including stale events after space is freed.

The plan catalogue has stable internal product IDs `100-monthly`, `100-yearly`, `200-monthly` and `200-yearly`. Account state retains the active product, store-owned product and any pending target separately from the currently selected offer. Every manual upload, automatic upload, retry, reservation and meter uses the active product’s allowance. Checkout captures its product ID so a later UI selection cannot change what is confirmed. A failed, cancelled, unavailable-price or pending purchase leaves existing capacity unchanged. Confirmation resumes a selected manual operation before scanning automatic backup. Explicitly abandoning the import clears its deferred work. Dismissing a pending-purchase notice or locking the phone must retain the account/device-bound selection. Recheck authorization, source access and capacity before resuming once after approval. If access has expired, ask the user to reselect the affected items. At a full 200 GB, no stale upgrade action can downgrade the account or clear its selection. Monthly/yearly changes retain the same capacity and follow store-confirmed effective dates. Derive the annual savings percentage from the two available, matching-currency store prices using a rounded comparison against twelve monthly payments. Omit savings when the comparison cannot be verified.

Help opens a page with Where copies remain, Recover access and Supported files. Contact support opens a short message form. The offline prototype records a sample request and identifies it as a preview. The signed app must submit the message to a monitored owner-controlled service, retain the draft on failure, deduplicate retries, and show delivery confirmation only after server acknowledgement. Keep attachments and filenames out of a support request unless the user deliberately supplies them. Privacy and Terms of service are separate reading pages. Checkout returns from either reader to the same product and selection. Serve the approved documents over public HTTPS and expose deletion requests on the web without requiring app installation.

Record the billing store on the account’s verified purchase. Show **Manage subscription in App Store** for Apple purchases and **Manage subscription in Google Play** for Google purchases, including a Google purchase viewed on an iPhone. An older account with an unknown billing store can use **Find your billing store** and its purchase receipt. On return, reconcile the store-reported status. The management link itself makes no change to renewal or storage. If a subscriber opens Veil on the other platform, keep their active allowance and route plan changes to the original billing store. Preserve the selected files and refresh entitlement on return. Suppress a second store checkout while an existing paid subscription is in force. Reconcile events per purchase so expiry of one record cannot revoke another verified active purchase or stack allowances.

Native purchase UI should show the store’s current amount and period, and accessible terms/privacy links. Store-confirmed effective entitlements determine when tier/cadence changes take effect; do not infer proration, refunds or renewal dates in client UI. See [Apple subscription guidance](https://developer.apple.com/app-store/subscriptions/), [Apple subscription disclosures](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) and [Google Play cancellation guidance](https://support.google.com/googleplay/answer/7018481?hl=en).

<a id="core-contract-final-interface-polish"></a>

### Final interface polish

Home has no total-item count and uses one date label per group. All uses document excerpts alongside media tiles; Files uses compact filename/type/size rows that retain long-press selection and direct viewing. Bundled PDF/text sample excerpts are escaped and never execute document code. Production thumbnails must come from a constrained native document renderer, with safe unsupported-file fallbacks. Home’s empty photo, video and file filters name the missing type. A folder with no files offers Add files. Initial uploads distinguish progress, verification, waiting and failure rather than promising immediate completion. Photo access offers selected or all photos for automatic backup; a new selected-access request starts with nothing selected, and an existing selected scope is preserved when edited. Picker copy ties source removal to verified cloud copies; native deletion consent remains the platform adapter’s responsibility.

The preview uses flexible scrolling content between its header and bottom navigation. On phones, it occupies the viewport and places review controls below the app. Short desktop viewports reduce the phone frame height. These responsive rules have been reviewed in source; browser layout and actual-device validation remain outstanding.

<a id="core-contract-definition-of-completion"></a>

### Definition of completion

The **prototype** provides the agreed core success/failure paths and can be handed to an engineer as the UI and interaction reference. Automated checks exercise the modeled interactions described above. Review credentials, scenario hooks and simulated services belong outside product flows. Native source-deletion consent and cloud verification must be replaced by actual platform/service results; their browser fixtures are not production proof.

The **production release** additionally requires real SDK/backend integrations; independent crypto/access-control review; ownership/isolation and quota tests; real-device tests for Photos/document permissions, background transfer, locking, playback, safe file previews, export, deletion and phone replacement; accessible layout/touch/keyboard validation; a configured store price and public retention/privacy terms. Do not label browser state tests as native-device or visual validation.

Source behavior is the reference for UI. This document defines the service and native boundaries. Production derives every renewal price, localized display and savings comparison from store products. If an implementation cannot meet an acceptance criterion, change the recorded state and copy together rather than making a success claim that the system cannot verify.

<a id="core-contract-neutral-app-lock-and-appearance-refinement"></a>

### Neutral app-lock and appearance refinement

Sign-out is an alert dialog headed **Are you sure you want to sign out?**, with exactly **Cancel** and **Sign out** actions. It has no subtitle, close icon or extra explanation. Cancellation leaves the current session intact.

**Settings → App lock** lets the user choose a six-digit PIN or a nine-dot pattern for this account on this device. To enroll a pattern, connect at least four distinct dots, lift, then draw the same pattern again to confirm. Short **Choose pattern** and **Repeat pattern** prompts distinguish the two steps. Each stroke advances or retries on release, without visible Clear, Continue or Unlock buttons. First enrollment requires fresh same-account verification. Biometrics start off per account and installation. Enabling them with an existing app PIN or pattern requires that credential, then successful native biometric authentication. Switching or removing a configured method requires the current credential. Five incorrect submissions trigger a cooldown of at least 30 seconds. A verified recovery for the enrolled account on the same device can reset the local method. The recovery form opens with a blank email field. Ordinary sign-out preserves the credential.

On the daily pattern lock, show a 3×3 grid of unlabeled dots. Omit the pattern heading, standing instructions and visible Clear, Unlock or Continue buttons. Check the completed stroke once when the finger lifts. A match opens the app. A single tap resets quietly. A short stroke or a wrong pattern clears the trace and briefly shows a retry message. When repeated attempts trigger the cooldown, keep its message visible until the waiting period ends. Canceling a stroke clears it without checking. Provide accessible names for the dots and a way to select them in order and finish using a keyboard or screen reader.

The neutral lock screen presents the enrolled method and conceals the previous view until authentication succeeds. Offer a fingerprint or Face ID shortcut when device capability, enrollment and the user’s preference allow it. Recheck availability when the app returns to the foreground and after an OS authentication error. Canceling leaves the screen locked, and the PIN or pattern stays accessible. When no app credential is enrolled, offer the available device credential. A phone without either can use verified account sign-in. Use the platform’s generic biometric label when it can authenticate but cannot reliably identify the sensor.

The HTML keeps sample PINs and patterns in session memory and simulates device authentication. Production needs a reviewed local verification mechanism, protected device storage and persistent throttling. Never log PINs, pattern sequences or biometric results with user-identifying data. Test hardware absence, missing enrollment, cancellation and runtime unavailability on real phones. [Apple authentication capability check](https://developer.apple.com/documentation/localauthentication/lacontext/canevaluatepolicy(_:error:)) · [Android biometric authentication](https://developer.android.com/identity/sign-in/biometric-auth)

Appearance includes **Teal, Blue, Violet, Rose, Amber and Graphite**, each with light/dark foreground and background pairs. Changing the accent updates the preview immediately. Each account remembers its own color on this device, and signed-out screens use teal. Light, Dark and System follow the installation’s display preference. The accent changes the interface. App identification in the operating system and access control are independent of that preference.

**Home Screen icon.** Settings → Appearance → App icon opens a preview of Veil’s folded V in six colors. Keep the launcher label **Veil**. The user can explore a color, cancel, or explicitly apply it. The installed icon belongs to this installation across account switches. The account accent, the installation’s display mode, and the local unlock method are independent choices. The HTML simulates the operating system’s response.

Use the six full-bleed PNG masters in `assets/app-icons/` for artwork. On Apple platforms, declare the primary and alternate icon sets in the shipping target, check `supportsAlternateIcons`, and reconcile `alternateIconName` after the system callback. On Android, prepare launcher components with stable entry routing and labels, generate masked adaptive resources with foreground/background layers, and supply a monochrome layer for themed launchers. The launcher controls masks and can tint the result. Preserve notification, share, deep-link and normal launch behavior while switching. Read back the actual selection on return. Show a retry if a supported change fails. [Apple alternate icons](https://developer.apple.com/documentation/uikit/uiapplication/alternateiconname) · [Android launcher aliases](https://developer.android.com/guide/topics/manifest/activity-alias-element) · [Android adaptive icons](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive)

<a id="core-contract-motion-and-document-presentation"></a>

### Motion and document presentation

Home uses a single transfer row for the first upload and for later transfers. The determinate bar measures transferred bytes across the active batch, including bytes from files already finished in that batch. Queued, waiting, verifying, and removal states use plain-language labels. A percentage belongs only to data transfer. A verification failure keeps the source intact. A denied Photos removal leaves the cloud copy available and shows **Finish moving**. The completion check appears after the requested operation succeeds. Idle Home has no transfer receipt after it clears.

While uploading or verifying, show the filename and thumbnail for the queue item actually being processed. Use a still poster for video and a format badge for a document. Animate a ring around the upright thumbnail. Change the preview when the scheduler advances to another item. Keep the button, thumbnail and batch progress bar mounted across byte updates. Pause, waiting, failure and completion stop the ring. Reduced Motion keeps the image and progress readable with static indicators. Screen readers announce each file or phase change once. A folder’s private preview appears in its own view or when the user explicitly opens Transfers. Home shows general progress for an import into a folder. Clear private previews immediately on lock, backgrounding and account changes. The **Photo & video import** review state sends two photos and one video through the normal queue.

The welcome carousel follows the same photo through three scenes. A check marks it in the picker, the cloud original is verified, and the user sees the choice to keep or remove the original in Photos. Illustrations have no interactive controls. Sign-up and sign-in stay stationary below the scene. Advance in order, then repeat. Support swipe, arrow keys and static, manually navigable scenes under Reduced Motion. Keep email and code fields stationary during transitions.

Key action feedback follows actual state changes: entering a picker, selecting a tile, verifying or completing a transfer, and moving a file between folders. Repeated background progress renders do not replay entrance effects or recreate a playing video. Effects have finite lifetimes, cancel when replaced or detached, and respect reduced motion. Native production can pair confirmed selections and completion with platform-appropriate haptics; haptics are not simulated as sound here. The HTML interaction tests cover timing/state and cleanup; visual pacing and actual touch-device presentation still require review in a real browser and native devices.

<a id="core-contract-optional-private-notifications"></a>

### Optional, private notifications

**Settings → Notifications** manages one master opt-in and three categories: **Action needed**, **Storage alerts**, and **Transfer complete**. The master starts off. Show categories only with app opt-in and OS permission. Within that opt-in, action and storage alerts are selected initially. Completion alerts have their own opt-in. When blocked, display one device-settings link. Signup requests no notification permission. Category choices are retained independently for each signed-in account on each device; permission belongs to the app installation/device. No notification feed, bell or unread counter is added to Home or navigation.

The HTML models authorization, a device-settings destination and generic notification events in memory; it sends no browser or native notifications. Its device-settings sheet is an adapter stand-in. Production must query actual OS permission, request it only after the user chooses to enable notifications, handle cancellation without treating it as denial, route denied authorization to native notification settings and recheck permission on return. Use [Apple’s UserNotifications authorization guidance](https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications), [Apple notification-settings URL](https://developer.apple.com/documentation/uikit/uiapplication/opennotificationsettingsurlstring), [Android notification permission guidance](https://developer.android.com/develop/ui/compose/notifications/notification-permission), and [Android app notification settings](https://developer.android.com/reference/android/provider/Settings#ACTION_APP_NOTIFICATION_SETTINGS).

A completed background upload/copy can emit **Your transfer is complete.** A photo/video move must wait for verified source-removal success before any completion event; when removal still needs foreground interaction it can emit **Open the app to finish a transfer.** instead. Failed batches can emit one generic attention event. Temporary waiting, offline, verification progress, user pause and cancellation produce no optional alert. Deduplication is per batch/event, with noncolliding identities for older individual jobs. Consume foreground or disabled events too, so opting in later cannot replay old results. Capacity alerts trigger at 90% and full quota; the full warning subsumes nearly-full until usage falls below the 80% reset threshold. Production capacity events must derive from authoritative account usage.

Use APNs/FCM and authenticated backend delivery for remote events, and native completion callbacks/local delivery where appropriate for device-owned work. Bind each push token to the authenticated account and device; remove that binding and pending/delivered account notifications at sign-out or deletion. Never put filenames, thumbnails, account details or file content in notification text or unencrypted push payloads. Opaque routing identifiers must still be checked against the authenticated owner. Notification taps wait for local unlock before opening the target, reject another account, and fall back to Home when a transfer is resolved, canceled or missing. Keep any platform-required background-transfer indicators generic; they follow OS rules independently of these optional alerts.

<a id="core-contract-launch-essentials-and-source-semantics"></a>

### Launch essentials and source semantics

**Search and rename.** Home searches filenames across all folders using literal, case-insensitive matching within the chosen type and date. It never sends private queries to analytics or stores them in browser preferences. Gallery options lists dates for the selected type on Home. Rename is beside Name in About for photos and videos. Other files keep Rename in More. The rename field opens with the basename. Put **Cancel** on the left and **Save** on the right, at equal width. Enter submits. Append the original extension automatically. A pasted matching suffix is accepted once, regardless of case. Preserve periods inside the name. A PDF with a missing suffix uses its stored PDF type. Validate the completed filename for emptiness, length and conflicts after sanitizing path and control characters. It changes only the cloud record’s display/export name, preserving bytes, content, identity, location and source originals. A renamed viewed file can remain open even when it no longer matches the current search. Production metadata updates need owner/session checks and conflict handling.

**Incoming system shares.** The external review scenarios Shared photo, Shared document and Shared while signed out stand in for OS share-sheet routing. Incoming content stays opaque until the owner signs in and unlocks, then opens directly in a single review with Add to Veil. No sample-selection step belongs inside the production app. Shared items always use copy intent, including photos. Confirmation retains the same source identity across expired plans, failed/pending purchases, insufficient quota and retry. A signed-out handoff can be bound only after explicit verified sign-in; an already owned handoff must never cross to another account. Implement iOS Share Extension/app-group transfer and Android ACTION_SEND/ACTION_SEND_MULTIPLE with platform URI/grant lifetimes; do not imply arbitrary external-original deletion.

**Direct camera.** Add → Camera asks for access only when used. Photo captures show Review/Retake/Discard; video uses Record → Stop → Review. The HTML reviews an existing sample clip and preserves its actual 0:08 duration rather than pretending to capture new media. Native production needs separate camera/microphone authorization where required, unavailable/interruption handling, permission-state refresh after device settings and protected temporary capture storage. A capture is never automatically written into Photos. It remains protected until server verification succeeds, including while offline, over quota, unsubscribed, canceled, or signed out. Canceling a queued capture returns it to resumable protected staging; clearing previews preserves it. Unqueued staging is visible only to the same account/device and can be resumed from Add. Explicit Discard, successful verified commit or confirmed account deletion can release its protected source. Native lock/background must stop capture/microphone activity and protect any retained partial capture.

**Limits and compound assets.** The selected V1 maximum is **20 GB per file**, expressed in decimal bytes, for the logical original, including all required components. Check the per-file cap before checkout for every offer. Check the whole batch against the proposed allowance for checkout and the verified active allowance for admission, including existing usage and outstanding reservations. Repeat the authoritative capacity check on retry. Oversized automatic sources remain intact while valid sources can continue. Failed oversize entries reserve no unusable cloud bytes. A native compound photo asset can include still/video/RAW/edit resources. The adapter must enumerate all required resources, preserve their relationships and metadata, reserve their complete byte total, and verify every required component before Photos deletion. The modeled resource-failure check prevents partial success from authorizing source removal; it does not prove a real Live Photo round trip.

**Supported files and audio.** Settings → Help → Supported files distinguishes preservation/export from in-app preview. Photo targets are JPEG/PNG/HEIC/HEIF/WebP/GIF/AVIF; video starts with MP4/MOV, with codec and device capability checks; audio MP3/M4A/WAV remains under Files. PDF/TXT have constrained previews. DOCX/XLSX/PPTX/ZIP and other opaque files can be preserved/exported without in-app editing or active-content execution. Native preview failure must preserve the original and offer deliberate export. The HTML supplies actual PDF/TXT/ZIP and WAV sample bytes, illustrated photo samples and two playable MP4 clips; it does not implement Office or all native image/video codecs. The embedded WAV is valid mono 8-bit PCM at 8 kHz, independently decoded with ffprobe. Audio has native controls, no autoplay, safe source validation, decoder fallback and exact-byte export. Playing audio/video elements survive unrelated progress renders, and pause before replacement/lock/close.

<a id="core-contract-preservation-preview-and-source-removal-matrix"></a>

#### Preservation, preview and source-removal matrix

Preservation means byte-identical exported source resources and their required relationships, not universal native preview or edit replay. Store the validated type and declared extension separately, constrain preview decoders, cap rendered dimensions/pages/memory and show a safe fallback for malformed or unsupported content. Never run imported scripts, macros or executable payloads. Apply the 20,000,000,000-byte logical-original ceiling and account quota to every row. Enable each native source class only after its own recorded device tests; the HTML's fixtures do not establish platform support.

| Source/type | Preserve and export | In-app preview target | May remove the source? |
| --- | --- | --- | --- |
| Selected local JPEG/PNG and supported HEIC/HEIF/WebP/GIF/AVIF | Exact original resources; retain metadata. Animation, orientation and color handling require a device fixture. | Native image decoder, with bounded thumbnails; unsupported codec gets About and deliberate export. | Only a manually selected, exactly attributable Photos/MediaStore original after complete verification and native consent. |
| iOS Live Photo, RAW/JPEG or edited asset | Enumerate still, motion, RAW/paired and adjustment/edit resources and their relationships. Test original-resource export and faithful restoration. | A supported still/paired rendition; label any reduced representation accurately. | Copy-only until the complete resource set and required restore behavior pass on actual devices. Picker-only or unavailable iCloud bytes never authorize deletion. |
| Android Motion Photo, HDR/HEVC or cloud/provider photo | Preserve the complete original container and authorized unredacted bytes when accessible. Do not infer a local original from a remote/provider URI. | Platform decoder capability; fall back safely. | Only a concrete authorized local MediaStore source whose identity/revision and round trip pass. Redacted, transcoded, remote or ambiguous representations stay copy-only. |
| MP4/MOV video | Preserve exact bytes and components; retain codec, orientation, dates and HDR metadata. | Native player/codec, bounded authenticated range reads and seek tests. | Same explicit manual-source gate; playback support alone is no removal evidence. |
| MP3/M4A/WAV audio | Preserve/export exact bytes. | Native player when codec is supported; no autoplay. | Files imports always copy. |
| PDF/TXT | Preserve/export exact bytes, independently of preview. | Constrained passive renderer; escaped text, safe document limits and a fallback. | Files imports always copy. |
| DOCX/XLSX/PPTX/ZIP and other opaque files | Preserve/export the admitted original; validate metadata without executing the file. | Type/name/size and explicit export; no editing or active-content promise. | Files imports always copy. |
| Native camera or incoming OS share | Protected owner-bound staging, exact-byte commit and export. Preserve a sole capture through interruption, lock, cache eviction and unpaid retention. | Native capture/review or safe type-appropriate preview. | Camera creates no Photos original. Incoming shares always copy; never delete another app's source. |

Store screenshots and Help copy must use the measured supported subset. Passing JPEG does not enable Live Photos, and passing MP4/H.264 does not enable every MOV/HEVC/HDR source. Record degraded copy/export paths on both supported OS minima and current releases.

**Devices and cache.** Settings → Signed-in devices lists account sessions and routes current-device signout through the normal confirmation. Ending another session requires a fresh email or provider challenge bound to the initiating account/device/session, target IDs and expiry. Wrong, expired or cross-account challenges cannot revoke access. Revoked current sessions stop modeled uploads, hide protected content, and require verified sign-in again. Production needs server-issued session IDs, server-side challenge verification, revoked refresh/read/upload access, short-lived object grants and current-session revalidation; UI hiding alone is not enforcement. Existing copies exported outside Veil cannot be remotely erased.

On-device storage separates cached previews from protected pending uploads/captures. Preview records are tracked only after viewing; exports are outside protected cache. Clear cached previews requires confirmation and never changes cloud quota, cloud originals, transfer jobs or pending captures. Signout clears local preview records while retaining owner-scoped pending source data. Count actual app-owned staged payload bytes once across queued and unqueued work. A reference to a gallery file consumes no staged payload bytes. Measure preview cache separately from protected staging and cloud quota. The browser model tracks sample-payload bytes, not actual encrypted native disk usage. Native implementation needs protected/encrypted cache files and manifest, lifecycle cleanup and no public-media indexing.

**Encryption and recovery.** The production contract remains account-recoverable encryption with service-managed envelope keys, as specified above. Privacy now states that authorized service infrastructure can decrypt files and that this is not end-to-end encryption. A PIN controls this installation; verified account recovery restores access through the account service. No encryption implementation or independent audit is supplied by this HTML. Avoid “only you can access” or recovery guarantees stronger than the implemented service.

<a id="core-contract-native-gallery-performance-and-first-two-phone-build"></a>

### Native gallery performance and first two-phone build

Use the release configuration on a named midrange Android phone and the oldest iPhone Veil supports. Record model, OS, refresh rate, app build, dataset and cache state. These are release targets awaiting measurements.

| Exercise | Acceptance on each phone |
| --- | --- |
| Open a cached Home with 10,000 mixed items | Preload the first screen’s protected thumbnails, terminate the app and open it through the configured lock. Measure from successful unlock to visible, tappable thumbnails. Across at least 40 runs per condition, the 95th percentile is at most 1.0 second. Collect separate samples with connectivity and in airplane mode. |
| Browse during an upload | On a connected phone, start a large video upload and repeatedly fling the gallery, open an item, swipe, then go back. Return to the same item and scroll offset. Record slow and dropped frames against the device’s actual refresh deadline. At 60 Hz, target at least 99% on-time frames over the scripted scroll. Progress updates must leave the visible tile views mounted. |
| Bound memory and I/O | Page the unlocked, account-scoped SQLite catalogue with an index on account, folder, date and stable file ID. Use a separate account-wide filename index for explicit searches. Page each result set with a stable cursor. Use a windowed native list with stable file IDs and display-sized thumbnails. Prioritize visible cells, cancel offscreen decoding and cap the protected memory/disk caches. Scrolling requests zero original-file bytes. Profile memory over repeated scrolls and verify caches release after lock or account switch as required by the device policy. |
| Interrupt and recover a real mixed move | Select a generated photo and a large video together on phone A. Interrupt the video partway, terminate the app and resume. Check that the originals remain on A throughout the interruption and until verified. Cancel or deny the first removal prompt after verification and confirm both originals are still present on A. Sign in on phone B, download the full originals and compare their resource lengths and SHA-256 hashes with the fixtures. Verify one committed record and one quota charge per file. Retry on A with fresh, explicit OS consent. Confirm only the selected originals leave Photos. Repeat with iOS and Android exchanging roles. |

Attach timing traces, the observed percentiles, app build IDs and the hash comparison for the synthetic fixtures to the release review. Record durations and counts with opaque run IDs. Keep filenames, previews and content out of production telemetry.

<a id="core-contract-required-native-and-visual-validation-before-release"></a>

### Required native and visual validation before release

Use a non-sensitive test photo on each target platform for the following acceptance walkthrough.

1. Back up the photo. Confirm its original is still visible in Photos and record the cloud file ID and used bytes.
2. Open Add → Photos & videos. Select the item marked **Original still in Photos**, choose **Remove from Photos**, then cancel. Retry and deny OS permission. After each attempt, verify that both copies, the cloud file ID and used bytes are unchanged.
3. On a final explicit retry, confirm native removal. Verify that only the intended original leaves the main Photos library and the cloud file ID and used-byte count stay the same. On a newly signed-in second phone, export the original and compare its bytes with the fixture.
4. Set a PIN and lock Veil. On a phone without enrolled biometrics, enroll a pattern, lock Veil and draw it on the unlabeled grid. Check that lifting the finger opens Veil on a match and clears the trace with brief feedback on a mismatch. Repeat with the keyboard or a screen reader. Open the applicable recovery action and verify the neutral sign-in screen reveals no earlier email or filenames. Complete same-account recovery and open the same cloud photo.
5. Play the **Video viewer** review clip for more than one minute without touching the screen. Pause and verify the idle lock after one minute. During active playback, background or lock the device and verify immediate concealment and pause.

The following checks require real-device evidence.

| Area | Required real-device evidence |
| --- | --- |
| iOS and Android media | Round-trip HEIC/HEIF/AVIF/GIF, Live/Motion Photos, edited/RAW assets, MP4/MOV H.264/HEVC, 4K/HDR/slow motion; compare hashes, components, dates/orientation and original playback |
| Documents and audio | Real PDF/TXT/Office/ZIP and MP3/M4A/WAV import/export; supported previews, unsupported-codec recovery and safe untrusted-document handling |
| Transfer reliability | Large files including exactly 20 GB and rejected above-limit files; unstable network, Wi-Fi changes, app suspension/termination, resume, token expiry and verification failures without duplicate charging or source loss |
| Camera and incoming shares | Camera/mic allow/deny/revoke/interruption, record/stop, lock/background, offline-only source preservation, provider URI revocation, signed-out/locked incoming share and multi-item handoff |
| Account/device security | Session revocation reaches remote clients and backend/object access; challenge expiry/replay/isolation, account recovery, key handling and cache erasure inspected independently |
| Launcher appearance | On supported iOS and Android launchers, select an icon, return Home, reopen Veil, switch accounts and restart. Verify the name, correct icon, mask, system tint, cancel and error handling. Check the recent-apps screen after leaving an open photo. |
| UI/accessibility | Real-browser screenshots and touch behavior at small/large widths, dynamic text, VoiceOver/TalkBack, keyboard focus, contrast, reduced motion, animation pacing, low-memory devices and native haptics |

Layout and playback controls still require a rendered browser pass and testing on iOS and Android hardware. Complete this matrix in TestFlight/Play internal testing and an independent security review before publishing.

<a id="core-contract-contracts-for-the-first-production-build"></a>

### Contracts for the first production build

Use these versioned endpoints and repository conventions. The backend engineer owns the OpenAPI export, Alembic migrations and worker transitions. The mobile engineer owns the generated client, encrypted local schema, and mapping from each result code to the existing prototype state. Check in `contracts/openapi.json`, `mobile/src/api/generated.ts`, example payloads for success and failure, migrations and a table of allowed transitions. CI regenerates the schema and client, fails on drift, and tests migrations against a populated previous schema. Keep test credentials and real media out of fixtures.

| Service operation under `/v1` | Request and result |
| --- | --- |
| `POST /account/bootstrap` · `GET /me` | Validate the identity token, bind the device to a live server session and return opaque account/session IDs. Return authoritative entitlement, used/reserved/allowed bytes and server time. Derive ownership from the session for every operation. |
| `POST /uploads` · `GET /uploads/{id}` | Admission takes a batch operation ID and an array of items. Each item has a client item ID, source kind, opaque source/version reference, intent and component manifest with roles, original lengths, digests and expected stored sizes. In one transaction, reuse active transfers and live verified files and reserve the remaining items together. A rejected batch creates no reservations or move intents. Return each item’s transfer/attempt or verified file ID, next action and applicable reservation, expiry, resource identities and encryption profile. Status returns the current phase and acknowledged parts. |
| `POST /uploads/{id}/attempts` · `POST /uploads/{id}/keys` | Retry a failed or expired attempt with its predecessor ID and a new operation ID. Recheck the session, entitlement and quota before reserving a new attempt. Replays return the same successor. A fresh candidate can reuse intact encrypted staging. Changed or lost staging requires fresh resource versions and keys. For key retrieval, recheck the live session and current attempt on every call. Return only its scoped resource keys and canonical associated-data IDs over TLS to the unlocked native module. Keep key responses out of caches and logs. |
| `POST /uploads/{id}/parts` · `POST /uploads/{id}/complete` · `DELETE /uploads/{id}` | A live session can request exact-length Worker grants for the current attempt. Complete and cancel specify the expected attempt. Complete accepts the part manifest and returns 202 while verification runs. Replays observe the same verification job or its committed result. Cancel returns the reconciled state, including any already committed file ID. |
| `GET /files/{id}/access` · `PATCH /files/{id}` · `POST /files/{id}/trash` or `/restore` · `DELETE /files/{id}` | Authorize read/export for an accessible version. Rename and trash/restore bind to a revision. Permanent delete requires trash state and explicit confirmation. Record a single usage change and tombstone at logical permanent removal, and durably enqueue physical cleanup. |
| `GET /sync` · `POST /folders` · `PATCH`/`DELETE /folders/{id}` · `POST /files/move` | Return file locations, folder revisions and tombstones. A move accepts file IDs, expected revisions, a nullable destination ID and an operation ID. Authorize every row and the destination for the account. Commit the selected files together. A replay returns the committed result. Folder deletion checks for live files and active import reservations in the same transaction. |
| Billing, devices and erasure | Implement the documented two store-verify routes and two authenticated webhooks. Add session listing, fresh-challenge issuance and consumption, remote-session revocation, move authorization/receipt and account deletion. Cover notification categories and token registration/update/unbind, app-share import and protected capture staging using the normal copy upload endpoints. Bind proof to purpose, initiating account/session/device, target, nonce and expiry. Consume it atomically with the action. |

Give folders stable, opaque IDs and enforce account ownership on the file-to-folder foreign key. Persist the chosen folder ID on a manual upload, including its device journal and pending purchase. Keep it in the admission fingerprint. Lock the destination when starting or finishing a write so a concurrent deletion cannot send a private file to Home. A missing destination must pause for a new choice. A folder rename changes its metadata only. Run the migration once for each account and sync its stable folder IDs to devices. Disambiguate a legacy folder named Home with a numeric suffix. During migration from older albums, preserve the first valid membership in the saved order as the file’s folder. Unassigned files stay on Home. Apply the conversion to files, trash and queued records, keep the same object IDs and verify unchanged byte totals.

Use account-scoped idempotency keys and canonical request fingerprints for retried mutations. Repeating the same request returns its durable result. Changed content under a reused key yields `409 idempotency_conflict`. Publish a stable error body with `code`, `retryable`, `request_id` and, when permitted, the current revision or transfer state. Map revoked authentication to 401, inaccessible resources to 404, stale revisions to 412, expired sync cursors to 410, oversized files to 413, unavailable allowance to typed entitlement/quota errors, and throttling to 429 with retry guidance. Retry eligible transient failures with bounded backoff. Before repeating a destructive or charge-bearing operation after a timeout, reconcile its durable result.

A checked-in retry fixture should demonstrate the entire outcome with one file and one transfer. For example, an upload reaches `{"transfer_id":"t1","phase":"verifying","file_id":null}` after complete. After a verified manual move, status becomes `{"transfer_id":"t1","phase":"committed","file_id":"f1","source_removal":"pending"}` on the originating device. Denying OS consent keeps file `f1` and its charged bytes. The removal retry revalidates `f1`; a second phone receives only its file metadata through sync.

<a id="core-contract-one-admission-one-charge-one-recoverable-original"></a>

#### One admission, one charge, one recoverable original

1. Use database integers for bytes. Apply the decimal 20,000,000,000-byte ceiling to the selected logical original, summing required source components for a compound asset. An exactly-at-limit original is eligible when the full stored footprint fits the plan. Reserve the declared encrypted original components and stored derivatives, including format overhead. Return both original and billable totals. Exclude staging copies, device cache and folder metadata from billed usage. Admit a manual selection atomically for its new items. Reuse matching verified records for removal-only selections and reserve nothing for those records. Autonomous backup can continue with individually eligible items.
2. Serialize admission, entitlement changes and finalization on the same per-account usage row. Lock in a consistent order, ensure `used + reserved + incoming <= allowance`, and insert one reservation per admitted transfer. Enforce one active transfer and at most one reusable live file per account/device/source/version across backup and move attempts. An explicit re-import after permanent deletion creates a fresh operation generation. Retain an exclusion for trashed sources so the next automatic scan cannot recreate a deliberately removed item. Preserve the exclusion across purge for unchanged versions already backed up, until an explicit new import or fresh source revision. Record explicit move intent separately under the new manual batch/item ID, including when the matching backup is active or already verified. Retrying that batch retains one intent and one transfer. The original backup request keeps its original fingerprint. A verified file in trash never authorizes source removal. Cross-account or cross-device content deduplication is outside V1.
3. Use a Cloudflare Worker for the upload data path from phone to R2. FastAPI allocates a fresh, private candidate key and multipart ID per component/attempt. Grant an exact part ordinal, length, attempt and expiry. Use equal 8 MiB encrypted parts with a final remainder. On a 20 GB upload this yields about 2,385 grants if issued one at a time. Batch capability issuance and load-test control-plane calls as well as data transfer. For each part, the Worker redeems its grant against FastAPI, which checks the live session, attempt, reservation and limits and returns a server-only presigned R2 UploadPart URL. For a zero-byte original, encrypt an authenticated empty payload and verify its original length as zero. The Worker pipes the request body through an exact-length stream to that URL, checks both stream completion and the R2 response, and records the part receipt. Bound concurrency and repeats by session/attempt. Keep the internal R2 URL out of mobile responses and logs. FastAPI owns completion, and the Worker has no independent R2 write credentials. Persist the sealing state before calling R2. If completion times out, reconcile the unique candidate key and multipart state, then verify the same candidate. The verifier reads that sealed candidate, checks encrypted length, authenticates/decrypts the complete stream, and compares each required component’s original byte count and digest with the manifest. Only a fully verified set can be published. A sealed key is never reused. This avoids an extra whole-object copy and keeps upload bytes out of the Render API. Measure the verification worker's single R2 read and include it in the cost/load test. [R2 multipart limits](https://developers.cloudflare.com/r2/objects/upload-objects/) · [Cloudflare fixed-length streams](https://developers.cloudflare.com/workers/runtime-apis/streams/transformstream/) · [Worker request limits](https://developers.cloudflare.com/workers/platform/limits/)
4. In one final PostgreSQL transaction, recheck account, session/attempt, retention state and entitlement, match actual stored bytes to the reservation, publish all required objects, convert the reservation into one ledger charge, append sync changes and enqueue notifications. Failed verification, expiry, cancellation or entitlement loss preserves protected sources on the phone. Release the reservation exactly once, invalidate grants for future work and schedule remote staging cleanup. Retry through the attempts endpoint rechecks admission and allocates a new attempt and candidate. Give every claim a new lease generation and require that generation plus the expected state to publish. A worker whose lease expired cannot publish after a new worker claims the job. A committed copy stays visible if cancel arrives after commit. Reconcile abandoned candidate objects and multipart uploads unreferenced by live work.
5. Model native source removal separately as pending, awaiting permission, denied/changed or OS-confirmed. Revalidate the live cloud file/version and owner/device binding online before each prompt, recheck the native resource revision, and request removal only for the explicit selection. If the OS callback is ambiguous or the app restarts, reconcile the native result before requesting removal again. Copy, camera, document, share and automatic backup paths never issue a Photos deletion request.

<a id="core-contract-cross-device-changes-and-erasure"></a>

#### Cross-device changes and erasure

Serialize account sync revisions in commit order using a locked per-account counter and an ordinal for multiple changes in the same transaction. For bootstrap, capture revision R and the matching visible rows in a single repeatable-read transaction into a temporary, account-bound snapshot with a TTL. Page that stable dataset using an opaque cursor, then request deltas after R. Pin a through-revision for each multi-page delta pull. Delta pages include stable order, continuation and tombstones. Apply a page and save its cursor in one local transaction. De-duplicate replays by revision and ordinal. Return `410 cursor_expired` for a pruned change history. Build a replacement manifest and swap it atomically, preserving local transfers, sources and uncommitted intent. Version metadata mutations using `If-Match`. On conflict show current state and let the person reapply an edit. Source handles and unfinished native removals stay on their originating device.

The server gives each trashed file a UTC deadline 30 days after trashing. Restore before that deadline retains the file ID and quota. At or after the deadline, restore cannot resurrect the file even if the purge worker is late. An explicit permanent delete and the expiry worker lock and retire the same file/version once. Track remote physical cleanup separately from logical quota release. Reconcile the usage ledger against live plus retained versions and alert on drift. Process pending/dead-letter cleanup jobs until they are resolved.

Account deletion enters an irreversible `deleting` state in the same transaction that consumes fresh proof, revokes sessions, blocks new grants/verification and enqueues erasure. Workers remove staged and final objects, derivatives, wrapped keys, local push bindings, auth identities and product metadata under a recorded retention schedule. Prevent a late upload, store notification or automatic bootstrap from reviving the old library. Use short-lived read grants and state their actual cutoff semantics. Existing direct read URLs can start requests until expiry, and active downloads and previously released local copies require separate treatment. Revalidate every new grant after revocation. If product copy promises a tighter cutoff, enforce it with session-checked bounded range requests and test actual propagation. [R2 presigned access](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) An offline phone cannot confirm remote erasure. At reconnect, require a trusted deletion outcome bound to that installation and account before purging its local data. Session expiry, ordinary sign-out and a generic authentication failure preserve protected pending sources for same-account resumption. Test reconnection after the deleted identity can no longer sign in. Record an unreachable device separately from completed server erasure. Completion records distinguish access blocked, primary data deleted, and backup-retention expiry. Restore drills replay the deletion ledger before restored data can serve traffic. Leave store subscription management separate.

**Acceptance before rollout.** Exercise a new account selecting six 19 GB files, a 100 GB subscriber whose new selection fits 200 GB after current usage/reservations, and a batch that exceeds even 200 GB. The first two can show the contextual 200 GB monthly/yearly offer when their full billable footprint fits. A 100 GB checkout must never open for an unfittable batch. When even 200 GB cannot fit, keep the selection and never open checkout. Run two-device quota admission for the last available bytes, backup/manual move for the same source, two simultaneous finalizations, cancel versus verification, loss of entitlement during transfer, restore versus retention expiry, concurrent rename, expired cursor during paging, and deletion versus a late verifier. Assert exact file/ledger counts, client-visible status and preservation of the original in each case. Test mid-upload and post-commit worker restarts, duplicate/out-of-order billing events and a database restore after account erasure. Attach evidence and owner in the repository.

<a id="core-contract-original-bytes-key-access-and-safe-moves"></a>

### Original bytes, key access and safe moves

**Who can decrypt.** Keep V1 account-recoverable. An authorized phone encrypts each original resource and thumbnail before uploading. Veil’s verification and account-access services can decrypt under scoped service identities. R2 holds ciphertext and opaque object names. Neon holds ownership, sizes, access state and wrapped keys. Protect display names, original digests and sensitive metadata from routine operator, analytics and log access. Account recovery can open verified cloud files on a replacement phone. A phone-only capture remains recoverable only on its original installation until verified. A local PIN controls entry on that installation. [Cloud KMS envelope encryption](https://docs.cloud.google.com/kms/docs/envelope-encryption)

| Build decision | Implementation and evidence |
| --- | --- |
| File format and playback | Trial Tink Streaming AEAD with its recommended AES128_GCM_HKDF_1MB template, using a fresh random Tink data key per resource version, including derivatives. Use canonical, versioned associated data containing opaque account, file, version, resource and role IDs. The upstream Objective-C binding lacks this primitive. Test a narrow Objective-C++ bridge to Tink C++ on iOS, Java on Android and Python for server verification. Only release a profile after independently reviewing interoperability, authenticated random-range seeks, full-length verification and bounded memory. Use encrypted file-backed staging to resume identical ciphertext. If staging has changed or was lost, restart with a fresh resource version and key. [Tink Streaming AEAD](https://developers.google.com/tink/streaming-aead) · [Tink language support](https://developers.google.com/tink/supported-key-types) |
| Key custody and recovery | Let the service generate and immediately KMS-wrap the per-resource key, bind the wrap to the same resource identity, and send the necessary plaintext key only over an authenticated TLS session to a native transfer or viewer module. Keep key bytes out of JS persistence, URLs, disk plaintext and telemetry. Record format version, wrapped key and KMS key/version. Separate key administration from decrypt roles and audit restricted access without content. Rewrap existing keys on rotation, retain old KMS versions while live data or in-policy backups depend on them, and test a matched DB/object/key restore before retiring a version. During erasure revoke reads and remove wrappers, blobs and derivatives under a tracked job. Reapply deletion tombstones on disaster restore before reopening reads. Publish the actual backup expiry window. [Cloud KMS rotation](https://docs.cloud.google.com/kms/docs/key-rotation) |
| Durable verification | Create a manifest of the authorized source revision and every required component’s role, byte length, SHA-256 and relationships. Persist the selected move/copy intent and account/device binding. The worker streams the exact frozen, service-only object versions from R2, authenticates the whole ciphertext, checks each recovered digest and length against the original manifest, and commits the complete component set, quota and file ID together. For a compound item apply the V1 20,000,000,000-byte limit to the sum of its original components. Separately reserve stored bytes for the plan ledger, including derivatives and predictable format overhead. No partial commit can authorize native removal. |
| Source removal | Require an unlocked foreground action on the originating device. Immediately before prompting, check the live account and device session, active committed cloud file/version and unchanged native revision/resource set. Deny if the cloud copy is in Trash or under erasure. Coordinate pending cleanup with server purge so a second client cannot permanently purge that copy during a removal request. Use a short-lived server removal intent with the file revision, session and device. While a live removal intent is outstanding, defer a conflicting move of the verified cloud file to Trash and let the user retry after the intent is resolved or expires. This keeps the live copy available and preserves the 30-day rule for items already in Trash. Account erasure retains its separate semantics. Reject expired intents before opening the OS dialog. Record and test the residual race when an OS dialog remains open past expiry or an account is separately erased. During ambiguous native outcomes keep the cloud copy, record the outcome as unconfirmed and reconcile before prompting again. Never infer deletion from loss of picker access. Denial or cancellation retains both copies. Explicit retry rechecks the match and reuses the same cloud record and quota. Native consent and cloud state are separate operations, so document race limits. |
| What stays accessible on lock | Use different protected material for the account’s local viewer/SQLCipher database and durable pending captures. Keep their wrapping keys device-bound in Keychain/Keystore. Only ciphertext stages and opaque upload checkpoints may be available to a background transfer after lock. A task that needs readable sources, decryption or additional user authorization waits for foreground unlock. Conceal both native and React content in recents, stop players and capture, close private data handles and clear readable buffers and temporary previews. Gate deep links, shares and notification taps through the same unlock/identity check. Sign-out removes session/preview access, stops grants and retains pending source ciphertext solely for a verified return of the same account. Revoke future grants server-side, use short fixed expiries on issued bearer URLs, and disclose the offline/cache boundary. [Apple Keychain accessibility](https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlockedthisdeviceonly) · [Android Keystore](https://developer.android.com/privacy-and-security/keystore) · [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) |

| Selected source | Native action |
| --- | --- |
| Apple Photos | Use PhotoKit read/write authorization limited to the selected assets where available. Resolve the precise PHAsset, enumerate PHAssetResource records and read them with PHAssetResourceManager. Preserve the still/paired video of a Live Photo, RAW/JPEG resources and original/adjustment/edited resources. A picker-only representation, inaccessible iCloud bytes or a resource bundle without a demonstrated faithful restore is copy-only or waits for the original. Confirm source and cloud identity again before the PhotoKit change request, then record its completion callback. Explain that iCloud Photos can propagate a deletion to other devices and the item can still be recovered from Apple’s Recently Deleted. [Apple asset resources](https://developer.apple.com/documentation/photos/phassetresource) · [Apple Photos deletion](https://support.apple.com/en-us/104967) |
| Android media | Use a concrete, authorized MediaStore URI for an eligible local original with its current volume/item identity, revision and unmodified bytes. Preserve a Motion Photo’s complete container. When a picker or provider returns a remote, transcoded, location-redacted or unresolvable representation, keep the original and label exactly what can be copied. Avoid widening access silently or reconstructing a MediaStore ID from a provider URI, name or hash. On API 30+ request native trash with createTrashRequest for eligible concrete URIs, then inspect the system result. On an unsupported platform/source use copy. Cloud-provider backups and external exports can remain. Files and incoming shares always copy. [Android photo picker](https://developer.android.com/training/data-storage/shared/photo-picker) · [MediaStore](https://developer.android.com/reference/android/provider/MediaStore) · [Android Motion Photo format](https://developer.android.com/media/platform/motion-photo-format) |

**Device acceptance before enabling Move.** Record phone and OS, build, fixture and redacted transfer/asset references. For both physical platforms back up an original, cancel removal, then confirm on a new attempt. Verify the main-library result, unchanged neighboring media, stable cloud ID and unchanged usage. Revoke access or edit the source while queued, repeat after moving the cloud file to Trash, sign out during cleanup and kill between OS success and recording its receipt. No unverified or different source may be removed. Test a real iOS Live Photo, edited RAW/JPEG and cloud-only original, and an Android Motion Photo, local HDR/HEVC, redacted item and cloud-picker selection. Re-export and compare each original component’s bytes, orientation, dates, motion and edit behavior. A missing component, unavailable permission or unsupported read/restore capability disables Move for that class. Label an explicitly chosen rendition as a copy and retain the source. A missing original must never become a successful original-quality move.

**Key and privacy acceptance.** On iOS and Android, test locked cold launch, fast app switching, OS authentication cancellation, failed PIN and pattern throttling across restarts, same-account recovery, offline staging, lock during playback/capture, sign-out followed by another account and remote revocation. Inspect recents, OS backup, caches, notifications, crash reports and diagnostic logs using a unique synthetic filename. Test encrypted random seeks across segment boundaries and near EOF, corrupt/truncated/wrong-resource rejection, network loss, ciphertext-only resume and a fresh phone reading files written by the other platform. Rotate the service wrapping key and restore an in-policy backup, verifying readable live files and continued erasure of previously deleted files. Record actual device, restore and independent review results before enabling production encryption and moves. Record these results against the release candidate.

<a id="core-contract-launch-catalogue-and-cost-model"></a>

### Launch catalogue and cost model

The owner confirmed these USD prices. These are product decisions and prototype fixtures, not evidence that live store products are active. Internal keys map to the actual records in each store. Fetch localized amount, currency, cadence and availability from the store for every production price. Show the annual total prominently; an equivalent monthly figure is secondary. Compare savings only with a matching-currency monthly quote for the same capacity.

| Internal product | Capacity | Confirmed charge | Monthly revenue equivalent | Entry point |
| --- | --- | --- | --- | --- |
| `100-monthly` | 100 GB | $6.99/month | $6.99 | Initial offer |
| `100-yearly` | 100 GB | $49.99/year | $4.17 | Initial offer |
| `200-monthly` | 200 GB | $9.99/month | $9.99 | Contextual full-100-GB or batch-capacity offer |
| `200-yearly` | 200 GB | $69.99/year | $5.83 | Same contextual offer, yearly choice |

**Scenario assumptions, not verified provider quotes.** The table models 15% and 30% store deductions, no taxes/refunds, and $0.015 per decimal GB-month for primary R2 storage. Re-check actual regional store agreements and current provider prices before launch. A separately recoverable second complete copy is modeled at the same per-byte price for clarity; its actual provider, isolation, recovery coverage and charges must be measured. Merely duplicating an object in the same failure domain does not prove independent recovery. Annual receipts are divided by 12 to compare ongoing liabilities, using unrounded arithmetic before displaying cents.

| Product | Net/month at 15% | Net/month at 30% | Two-copy storage at 25% use | Two-copy storage at full use | Remainder at full use, 15% / 30% |
| --- | --- | --- | --- | --- | --- |
| 100 GB monthly | $5.94 | $4.89 | $0.75 | $3.00 | $2.94 / $1.89 |
| 100 GB yearly | $3.54 | $2.92 | $0.75 | $3.00 | $0.54 / −$0.08 |
| 200 GB monthly | $8.49 | $6.99 | $1.50 | $6.00 | $2.49 / $0.99 |
| 200 GB yearly | $4.96 | $4.08 | $1.50 | $6.00 | −$1.04 / −$1.92 |

These remainders are **not profit**. They precede API/auth/worker hosting, PostgreSQL and backups, upload-gateway requests/CPU, verification reads and compute, KMS, email, push, operation fees, temporary multipart data, local/native build services, support, labor, tax, refunds and acquisition. Billable usage includes derivatives and encryption overhead; infrastructure recovery copies remain an operator cost rather than an extra user quota charge. Direct R2 egress pricing does not eliminate verification-worker ingress or other provider transfer charges. [R2 rates](https://developers.cloudflare.com/r2/pricing/) · [Apple subscriptions](https://developer.apple.com/app-store/subscriptions/) · [Google Play fees](https://support.google.com/googleplay/android-developer/answer/112622?hl=en)

**Ninety-day expired-data liability.** At the illustrative rate, a fully used unpaid 100 GB library costs about $4.50 for 90 days with one copy or $9.00 with two. A 200 GB library costs about $9.00 or $18.00 respectively, treating 90 days as three 30-day billing months. Actual month lengths, billing units, cleanup lag, notice/reconciliation holds and operations change the amount. Attribute expired retained byte-days and outstanding recovery copies to the paying cohort instead of treating unpaid accounts as free. Example: 1,000 full 200 GB yearly accounts yield about $4,957.63/month after an assumed 15% deduction, while two full copies alone cost $6,000/month. Another 100 full expired 200 GB libraries add about $600/month until cleared. This scenario requires funding or a changed cost structure before launch.

**Funding and launch gate.** Record modeled 25%, 50% and 100% utilization, monthly/yearly mix, retention/churn, failure/retry rates and measured cost per verified GB. Include realistic expired-library cohorts, the separately recoverable copy, storage holds, shared fixed costs and a funded reserve for already-sold annual commitments. Track both cash runway and monthly service liability. The owner must explicitly accept a measured sustainable plan or funded loss case before activating a paid production cohort. Preserve the confirmed prices during implementation; do not silently remove recovery, shorten the confirmed retention promise or change prices to make a spreadsheet positive. A $2 infrastructure target is an unproven target, and the full-use two-copy scenarios above already exceed it. Publish no durability guarantee before its restore evidence exists.

<a id="core-contract-store-submission-and-release-operations"></a>

### Store submission and release operations

| Accountable role | Work and evidence needed |
| --- | --- |
| Business owner | Supply the legal seller and privacy contact, territories, verified support/domain access, store accounts and authorized maintainers. Accept store agreements and complete the stores’ banking/tax setup. Verify the support channel is monitored and the public policy and deletion URLs are owned before publishing. Implement the confirmed four-price catalogue and 90-day expired-paid-library policy. Approve storefront activation, grace settings, refunds workflow, delivery channels and the measured funding of recovery copies and retained expired data. |
| Release engineer | Register bundle/package IDs, share-extension ID, signing and store records under the seller. Separate development and production auth, push, store hooks and data. Validate production OAuth redirects, email DNS and Apple private relay sender, APNs/FCM delivery, store purchase/reconciliation permissions and catalog availability. Assign owners for credential renewal and recovery. Exchange secrets through a managed secret store. |
| Privacy owner | Publish separate accessible Privacy and Terms URLs and a web entry point for verified account-deletion requests. Link them in-app and in the appropriate store fields. Cover account IDs, files and metadata, transaction references, push tokens, diagnostics, processors, purposes, retention including backups and any justified exceptions. Match Apple App Privacy and Play Data safety answers to the shipped SDKs and actual traffic. Account-recoverable keys give authorized service infrastructure decryption capability. |
| Mobile and backend leads | Deliver in-app account deletion after fresh same-account verification, revoke sessions and Sign in with Apple tokens where used, reject new grants, record erasure progress, disclose the completion window and confirm completion. Show the billing store’s management link and renewal consequence without delaying an immediate deletion request. Test the web and in-app paths, including cleanup of keys, derivatives and replayed jobs. |
| Store release lead | Provide actual device screenshots, accurate description, localized paywall and store copy, age/content ratings, review contact and a dedicated synthetic reviewer account that works with OTP without staff intervention. Keep backend and seeded media available throughout review. Document how reviewers reach the gated 200 GB offer if offered. Complete Apple encryption/export questions for the chosen crypto. Submit Play broad-media permission declaration if needed for persistent backup, with a picker-based manual path when permission is unavailable. |

[Apple review access and completeness](https://developer.apple.com/app-store/review/guidelines/) · [App Privacy details](https://developer.apple.com/app-store/app-privacy-details/) · [Apple encryption declaration](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/) · [Apple account deletion and token revocation](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple) · [Play User Data and deletion URL](https://support.google.com/googleplay/android-developer/answer/10144311) · [Play permission review](https://support.google.com/googleplay/android-developer/answer/16558241?hl=en)

Exercise purchase, pending approval, restore, renewal-off, grace, hold/expiry, reactivation, refund/revocation, downgrade while over quota, duplicate events and cross-platform sign-in. Paid access follows the verified store entitlement and its effective dates. Preserve paid access during store-granted grace. On effective hold or expiry block new/resumed writes. Effective paid expiry starts the 90-day policy above; retain authenticated read/export and deletion during that window, with mandatory notices and reconciliation before erasure. Reconcile the entitlement at final upload commit and keep any uncommitted local source. Restore never silently binds another account’s purchase. Reconcile from verified current store state after duplicate, delayed or missed events. Acknowledge qualifying initial Play purchases within three days and alert well before the deadline. [Google subscription lifecycle](https://developer.android.com/google/play/billing/lifecycle/subscriptions) · [Apple billing grace](https://developer.apple.com/help/app-store-connect/manage-subscriptions/enable-billing-grace-period-for-auto-renewable-subscriptions/)

Start with signed TestFlight and Play internal/closed builds and synthetic media. For Play personal accounts created after November 13, 2023, plan for 12 continuously opted-in closed testers over 14 days before applying for production access. Choose the initial storefronts explicitly. Percentage rollouts are an update mechanism. For first release, use beta cohorts and a controlled publication date. [Play testing eligibility](https://support.google.com/googleplay/android-developer/answer/14151465) · [Apple phased updates](https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/) · [Play staged updates](https://support.google.com/googleplay/android-developer/answer/6346149)

Release requires the signed build IDs, device evidence, independent security review, a successful restore of matching metadata, keys and objects, a deletion drill and an owner for incident response. If verification or source attribution is unreliable, disable new source-removal authorizations immediately and preserve protected local originals. If billing is delayed, retain pending purchases and resume reconciliation. Stop the affected rollout or new writes as needed while preserving read/export. Restore the previous compatible backend or ship a signed app fix, record the affected cohort and reconcile jobs before resuming. Set and rehearse recovery time, data-loss tolerance and backup expiry with the owner.

<a id="core-contract-implementation-details-that-cross-service-boundaries"></a>

### Implementation details that cross service boundaries

| Boundary | Required behavior and acceptance |
| --- | --- |
| Account identity | Use the verified provider issuer/subject and a stable Veil account UUID. Email OTP sign-in verifies current mailbox control. An Apple relay address or matching Google email alone cannot merge two libraries. Require proof of the existing account to link another credential. Bind mobile auth callbacks to the initiating flow with the provider-supported state, nonce, PKCE and exact redirect registrations as applicable. A reused or cancelled callback cannot open a different account. Rate-limit OTP issue and verification, expire and consume a code once, and keep raw codes out of logs. Test private relay, two accounts with similar addresses, expired codes and account deletion followed by a fresh signup. |
| Install and platform support | Pin the Expo/RN runtime and native module set together. Record the minimum iOS and Android versions and current store submission targets from the chosen supported release in the repository. Test those minima and a current OS on each platform. Probe optional APIs at runtime. Degraded media access offers the applicable copy or permission flow. App color, lock and PIN settings are separate from authentication and media permissions. |
| Resilience and local disk | Preflight disk space for protected source capture and encrypted staging. Surface a recoverable space error and retain any sole pending source until the user can resume or explicitly discard it. Apply the Wi-Fi-only preference to automatic backups. Schedule explicit moves independently so they can finish on cellular. Force-quit, reboot, a revoked OS permission or an expired session may require reopening and unlocking. Reconcile exact parts with the API before resuming and keep neighboring files intact. |
| Offline and revocation | An unlocked cached listing may be stale. Keep confirmed changes and pending edits distinguishable. Cloud writes, key grants, deletion authorization, exports requiring a fresh download and billing confirmation reconcile online. New URLs for encrypted reads expire within a short configured interval (initial target 60 seconds). Refresh authorized requests for longer video playback. Measure across lock and session revocation, including a video request already in flight. |
| Price display and sharing | Read capacity and storage alerts from the server’s usage ledger and verified allowance. Read the checkout price from the selected localized store product. Calculate annual savings only from comparable monthly and annual prices for the same tier and currency. The OS share sheet hands out a copy of the chosen file. Clear app-owned export temporaries after the recipient handoff or cancellation and on a subsequent cleanup pass. The recipient may retain its own copy. Test an interrupted handoff and reopening on a different account. |
| Accessibility and visual states | Set platform roles/labels for icon-only actions, focus restoration after sheets, announcement of progress phase, and accessible actions for swipe, zoom, viewer navigation and long press. Keep gesture alternatives available to assistive technology without adding visible tutorials or counters. Test large accessibility text, portrait/landscape playback, reduced motion, dark mode, safe areas, native back navigation and multi-select. |
| Operations and recovery | Provide liveness/readiness checks and redacted alerts for duplicate finalizations, verification backlog, send/receipt failures, missing cloud objects, failed erasure, purchase acknowledgments nearing deadline, and usage/ledger drift. Give operators runbooks to pause new moves globally, disable new grant issuance or isolate one affected account; application reads follow the active privacy/deletion state. Keep operational access restricted and auditable. |

<a id="core-contract-environment-inputs-and-restoration"></a>

### Environment inputs and restoration

Deliver an env template per process. The following are configuration groups to validate at startup or before release. The mobile build contains public identifiers and endpoints only.

| Owner | Inputs |
| --- | --- |
| API, verifier and transfer gateway | Neon runtime/migration credentials and region, auth issuer/audience/JWKS, R2 account/bucket and scoped identities, gateway redemption identity, KMS project/key and service identity, object/read and transfer timeouts, retention and backup configuration. |
| Auth service and email | Environment-specific origins, Apple/Google app clients and callback destinations, session signing material, Resend sender domain, sending key, allowlisted mobile return URLs and Apple private relay registration. |
| Mobile build | Public service endpoints, bundle/package and extension IDs, entitlement groups and public store product IDs. Use the platform client registration appropriate to each provider. |
| Release signing and server billing | Keep signing keys in the release signing system. Keep store API credentials, webhook verification configuration and push sender credentials in the relevant server environment. Validate the support, Privacy, Terms and deletion destinations before release. |
| Owner and on-call | Named people accountable for signing, privacy, billing and recovery, approved storefronts/prices, real support inbox, budgets and alert destinations. Keep synthetic reviewer access separate from customer accounts. |

Define and record the actual database restore window, object recovery coverage, key-retention period, recovery time and recovery point *before promising them to users*. Account for the bytes and access charges of any independent media backup. R2 storage durability, a copy of the database, and an independently restorable copy of media address different failure modes. Verify a clean staging restore after a metadata loss and after a media object is missing. A recovery policy is proven only for the failures actually recovered. Record which losses the chosen recovery design covers and what it costs. If the missing-object drill cannot recover a moved original with matching bytes, keep that source class copy-only until recovery is demonstrated. Reconcile any account/file erasures made after the restored snapshot while traffic is still disabled.

<a id="core-contract-pinned-feasibility-and-evidence-gates"></a>

#### Pinned feasibility and evidence gates

Record actual compatible versions and lockfiles at the first successful native build: Node/Expo/RN, Xcode and deployment target, Android SDK/Gradle/JDK, native picker/transfer/billing modules, SQLCipher, Tink on all three platforms, Python/FastAPI and Better Auth. This packet defines the candidates; it does not claim an unbuilt version combination is compatible. Check provider and store requirements against current documentation before pinning. A failing gate returns to a reviewed adapter/profile decision rather than silently changing the security or preservation promise.

| Gate | Required artifact | Remains disabled/unproven until it passes |
| --- | --- | --- |
| Native feasibility | Signed/development build on each physical platform, protected disk staging across restart, bounded memory and native consent with a disposable fixture. | Source-class Move; background capture/recovery claims. |
| Streaming format | Pinned iOS Objective-C++/Tink C++ bridge, Android/Python interoperability fixtures, canonical associated data, corrupt/truncated/wrong-resource rejection, authenticated random seeks and exactly-at-limit staging. | Production encryption profile and customer media ingestion. |
| Identity and privacy | Real-provider login/recovery/strong-factor evidence, two-account and two-device adversarial tests, local lock/SQLCipher inspection, immediate recents shield and independent access/key review. | Customer data and security sign-off. |
| Exact recovery | Fresh second phone restores every component with matching length/SHA-256 and required relationships; selected-only native consent passes both directions. | Removal for each unproven source class. |
| Disaster recovery | Separately recover missing metadata and an actually missing object with matching keys/bytes; replay erased/expired-library tombstones before reopening service. | Durability/recovery claims and removal without that recovery coverage. |
| Commercial lifecycle | All four real sandbox products, ownership, delayed/replayed events, grace/expiry, 90-day notice/purge holds and timely-renewal races. | Paid production activation. |
| Release | Device/accessibility/performance evidence, actual public routes, measured cost/funding plan, exact signed candidates and independent release approval. | Public publication. |

Each record includes commit/build, pinned profile/versions, environment, device/OS, fixture, command/steps, expected and observed result, evidence and reviewer. Use passed, failed or pending with a named dependency. Browser fixtures, local provider substitutes and sandbox outcomes stay separately labeled; none is an independent audit or a guarantee of perfect security.

<a id="core-contract-evidence-at-the-time-of-handoff"></a>

### Evidence at the time of handoff

**Checkout and import evidence.** The HTML checks the whole selected batch before opening the store and again at confirmation. Delayed approval retains a source reference, type, byte length and revision per selected item, scoped to the initiating demo account and device. In **Purchase awaiting approval**, submit the sample purchase, choose Done, restart the sample app, approve the sample purchase while locked and unlock. The same mixed batch enters the queue once. A changed or unavailable source requires review. Cancelling the import still allows the store to settle. The **Selection exceeds plan** scenario lets a reviewer return to the two checked items without opening the store. The review controls model a restart and a verified store event inside the current browser session. Reloading the HTML starts a fresh demo. Encrypted journal recovery after a real process exit and real store reconciliation require the signed native build.

The viewer removes animated thumbnails immediately when the app locks, signs out or detects a revoked session. An interrupted transition cannot dismiss a viewer opened after unlocking.

The self-contained HTML was exercised with Node-based interaction suites, including navigation from empty Home to Folders, return to each page’s scroll position, moves from Home, active-item previews, scoped import, cross-folder search, restore and viewer return, cellular moves beside waiting backups, pattern enrollment and recovery, and per-device unlock choices. The two embedded H.264 samples decoded in full at 8 and 68 seconds. The sample PDF, text, ZIP and WAV opened and their sizes matched the fixture manifest. The packet includes portable checks with run instructions in [Regression checks and test guidance](#regression-checks); record current counts and outcomes from the runner. Some scenarios overlap across suites. This evidence covers simulated flows and sample assets. Real browser layout/screenshots, native device access and deletion, provider sign-in, billing, deployed storage, encryption interoperability and restoration require evidence from the implementation. Record actual build and device results in the engineering repository.

---

<a id="production-review"></a>

## 5. Veil production review

**Decision for the team.** Start the native build. Keep Home, Add and Settings and the existing folder model. The first milestone is a mixed photo/video move that survives interruption and restores the originals on a second phone. Keep original removal disabled for each source class until that class passes the restore and consent tests. Build the rest of the gallery around that path.

Updated December 10, 2026, against the prototype and contracts in this packet. This is an implementation review, not an independent security audit. The reference uses simulated accounts, transfers, purchases and operating-system prompts. Native performance, cryptographic interoperability, delivery of notices and recovery still need measurements from signed builds and staging. See [delivery status](#delivery-status) for current evidence and pending owners.

| For this decision | Use this reference in the packet |
| --- | --- |
| Screen hierarchy, gestures, folder behavior and existing copy | [Interactive prototype](veil-prototype.html) |
| Native visual values and component states | [Design tokens](veil-design-tokens.json) and [visual reference](veil-design-reference.html) |
| Fixes, release priorities and acceptance evidence | This review. The native changes explicitly called out here take precedence over the corresponding sample presentation. |
| Service contracts, quotas, erasure, keys and operational behavior | [Core engineering handoff](#core-contract) |
| Execution order, repo setup and release ownership | [Claude instructions](#implementation-instructions) and [team workflow](#team-workflow) |

<a id="production-review-findings-to-act-on-first"></a>

### Findings to act on first

| Priority | What the review found | What Claude should deliver and how to check it |
| --- | --- | --- |
| Before enabling original removal | An upload can finish sending bytes before it is verified. A verified single image can still be an incomplete copy of a Live Photo, edit or RAW pair. The prototype represents the states with fixtures. | Gate removal by platform and source class. Prove all required original resources can be exported and opened on a second phone. Compare byte counts, hashes, relationships and replay of edits or motion where applicable. Deny OS removal once and check both copies. Retry without another upload or quota charge. |
| Before storing customer media | The chosen key model supports account recovery. Authorized Veil services can decrypt the originals. The native streaming format and key access have no independent review evidence in this packet. | Publish precise Privacy copy, isolate unwrap permissions, and review the native encryption bridge, key lifecycle and restore path. A lost device, a compromised account and a service operator have different capabilities. Test each boundary separately. |
| Before taking payments | The confirmed catalogue has 100 GB monthly/yearly ($6.99/$49.99) and contextual 200 GB monthly/yearly ($9.99/$69.99). Fixtures cannot verify real products or proceeds. | Query the exact selected live product and verify batch capacity before checkout. Test all four products, initial over-100-GB selection, full-account upgrade, missing quotes and a non-USD storefront in both sandboxes. Fund the measured recovery and expired-data liability before production activation. |
| Before account deletion ships | The prototype shows **Account deletion started** when the modeled request is accepted. The receipt can be checked again after verifying the same account. | In production, disable access on acceptance and show the approved erasure window. Verify primary storage, derivative and backup milestones before claiming completion. Exercise failed requests and repeated requests in staging. |
| Before expired-library erasure | The owner chose a separate 90-day window after effective paid expiry, with advance notices, read/export and cancellation on timely renewal. | Use the core contract's verified store dates and server clock. Test notices at expiry and 30/7/1 days before the deadline, missing-delivery/store-reconciliation holds, timely renewal delivered late, tombstones and pending local captures. No client clock or simulated email proves real erasure safety. |
| Before visual sign-off | The browser reference adopts shared 16/14/12-pixel body/detail/caption roles at a standard root, 48-unit action targets and selected chips with weight and outline. Filled surfaces alone do not establish selected state. | Preserve these roles in native styles with Dynamic Type/font scale. Verify every accent, actual hit bounds, long names and reflow at the largest supported text size in both languages of a localization smoke test. Source/CSS checks alone do not prove rendered accessibility. |
| Before performance sign-off | Transfer ticks can update a mounted row. The prototype still produces a full gallery from the matching collection. The sample collection cannot establish native scroll speed. | Read paged metadata from the unlocked local index. Use a windowed grid with stable IDs, bounded thumbnail decoding and a progress subscriber scoped to the transfer row. Run the 10,000-item test below. |
| Before submission | Help records a local support request in the preview. The public policy and deletion screens are available offline. The packet contains a fixed demonstration code and fixture prices. | Connect the owner-verified support channel and public HTTPS privacy, terms and deletion routes. Reject fixtures in release configuration. Verify the signed build opens the correct storefront and public pages. |

**Copy and lifecycle acceptance.** In the harness, exhaust 100 GB, make the quote unavailable and inspect both the storage notice and checkout. Neither may retain a stale amount. Inspect both 200 GB cadences when eligible. An accepted account-deletion request and an expired-library purge schedule must distinguish acceptance/scheduling from verified physical completion. Repeat the same cases in staging with failed requests, failed notices, delayed store reconciliation and duplicate requests; each must reconcile its existing durable job.

<a id="production-review-feature-decisions"></a>

### Feature decisions

| Decision | Scope and reason |
| --- | --- |
| **Keep for V1** | One mixed photo/video picker, a separate Files picker and private Camera. Originals keep their quality. An explicit move can lead to OS removal after verification. Files, incoming shares and automatic backups create copies. Direct capture needs protected local staging until its only copy is safe. |
| **Keep for V1** | Home for unfiled items, one-level folders, explicit cross-folder filename search, full-screen media, device sessions, download/export, Recently deleted and optional automatic backup. These cover storing, finding, organizing, recovering and leaving with one’s originals. |
| **Add to the native build** | A privacy screen installed before private content appears, a protected pending-import journal, and a redacted operational switch that stops new original-removal authorizations while reads continue. Each already has a behavioral contract. Implement and test it outside the browser. |
| **Prototype implemented; native pending** | A completed cloud folder move offers one **Undo** for eight seconds. It atomically restores previous locations only if every moved item's revision/current location and required folders still match. A conflict preserves all current locations. A later move replaces the offer; timeout, replacement toast, lock/background, sign-out, new device or restart invalidates it. The offer belongs to the live account/device/session. Native requires authenticated atomic backend revision checks and integration/device evidence. Undo never reverses Photos removal, Trash, transfers, content or quota. |
| **Keep consistent in production** | One pricing result supplies the plan row, storage notice and checkout; absent quotes show Price unavailable. Keep the plan name, total price, period and one next action. Native motion follows tokens, and deletion copy follows the verified lifecycle milestone. Preserve these contracts rather than reviving older fixture templates. |
| **Keep out of V1** | Activity tab, eye/dim toggle, viewer counter, zoom menu, quality setting, extra vault password, decorative plan chips, whole-phone duplicate scans, public share links, recipient inboxes and referral tracking. Each adds surface area or implies control outside Veil’s permissions. |
| **Production security gate** | Provide an enrollable passkey or maintained second-factor option and independently review its recovery path, credential changes, new-device proof and account takeover. The prototype demonstrates OTP/OAuth entry only; a local PIN/pattern does not secure a replacement-phone cloud login. Optional “share without location” remains a separate future export feature; keep byte-preserving export available. |

<a id="production-review-screen-and-copy-decisions"></a>

### Screen and copy decisions

| Journey | What the user sees | Acceptance check |
| --- | --- | --- |
| Welcome and sign-in | Three scenes show select, verify and choose whether to remove. **Create an account** and **Sign in** stay in place. Account entry offers email code, Apple and Google. | Autoplay pauses on focus or background. Reduced Motion and screen-reader navigation allow manual advance. OTP supports paste/autofill, expiry and resend. Cancellation returns to the same step without revealing a prior account. |
| Locked or returning | Neutral PIN or pattern. Fingerprint or face appears only if the device can use it and the person enabled it. PIN submits at six digits. Pattern submits on lift. | A cancelled biometric prompt leaves the fallback usable. Give assistive technology equivalent actions. Lock while a video, transition, picker or sensitive modal is open and inspect the first visible frame on return. |
| First catalogue read | **Loading your files…** while loading. With no cached catalogue and no connection, show **Connect to load your files** and **Retry**. Keep a known catalogue visible offline, including confirmed empty. | Interrupt a first load before it completes. Reconnect, then switch accounts while the request is in flight. Verify the current session sees only its own confirmed result. |
| Empty and populated Home | After the account confirms zero active files, **No files yet** and one contextual **Add photos, videos or files**. The bottom Add action stays available. Populated Home shows Search all files, gallery options and labeled type chips. The header contains the Folders link. | Create an empty folder without changing the empty Home. Move the last unfiled item and see **No files on Home**. Search by filename across folders, clear the query and return to the unfiled list. |
| Folders and Move to | The directory shows compact folder icons with each count inside and the name below. Each folder has its own Back, title, options and contents. The picker shows destinations that can receive at least one selected item. The header plus creates a folder. If there are none, show **New folder** in the body. | From Home, with only **pic1** available, render one folder row. A current location has no row. **Move to Home** is a separate action when an item is filed. Moving a mixed selection keeps IDs and storage usage stable. |
| Add and import | The sheet opens directly to **Photos & videos**, **Files**, **Camera**. In a folder, the title identifies the destination. **Move files from Home** in folder options opens the actual Home grid with selection already active. Its fixed action shows the destination folder. Cancel returns to that folder. | Select a photo and video together. Interrupt, lock, then resume. Pending checkout preserves selection and destination for the same account and device. A deleted destination requires a fresh choice. |
| Transfers and source removal | **Uploading** shows current file and progress. **Verifying cloud copy** follows transfer. A failed verification keeps the original. After verified save and denied removal, say **Original still in Photos** and offer **Finish moving**. | A copy may finish after verification. A move finishes only after the applicable OS confirmation. Files never invoke Photos deletion. Explain Recently Deleted and other synced copies at the removal decision. |
| Photo, video and file viewer | Tap media to toggle chrome, swipe to browse inside the current result set, pinch to zoom. Photo/video actions are **Share**, **Move to folder**, **Trash**. More opens a bottom sheet with **About**. The document menu includes **Rename** and **Download**. Rename edits the basename and keeps the original suffix. Download asks before making a copy outside the app lock. | Open, swipe, close and return to the same grid position. Pause on background. Keep full filenames and types accessible in About. Never open an unsupported document in another app without an explicit handoff. |
| Plan, settings and recovery | Settings opens with App lock and Signed-in devices. Photo backup owns its permission and mobile-data controls. Help contains Supported files. Privacy and Terms are distinct pages. Sign out offers **Cancel** and **Sign out**. Expired storage shows the exact retention deadline after unlock, Renew and Download files. | Verify first enrollment/biometric opt-in, denied/empty grants, cellular moves beside waiting backups, all four localized quotes and paid expiry. Timely renewal cancels scheduled erasure. Explicit account deletion remains separate from the expired-library clock. |
| Trash, share and permissions | Cloud Trash is recoverable for 30 days under the server deadline. Download and Share create outside copies. On limited media access, use the exact items the platform grants. | Cancel a share, inspect temporary-file cleanup, confirm another app can retain an intentional export, and restore a trashed file after its folder has gone. Only a confirmed new location can send that file to Home. |

**Wording rule.** Use the verb that describes the consequence. **Move to folder** changes cloud organization. **Move to Veil** can lead to OS removal of an eligible original. **Add** and **Back up** create copies. **Trash** starts retention. **Delete permanently** ends recoverability under the product policy. “Private” needs no repetition on an unlocked Home or on the lock screen. Device approval, exports and other cloud backups each have their own scope.

<a id="production-review-visual-specification"></a>

### Visual specification

Light is the first-install default. Light, Dark and System are installation preferences. The in-app accent belongs to the account on this device, signed-out UI uses teal, and the launcher icon belongs to the installation. Changing its artwork personalizes the app. The lock and account controls provide access protection.

<a id="production-review-palette"></a>

#### Palette

These are sRGB values. The tokens preserve the current canvas, surfaces, typography colors and six accent families. The control outline and the success/danger fills standardize formerly local styling. Every component takes semantic tokens. A success check always uses success styling even when the account accent is rose.

| Role | Light | Dark | Apply to |
| --- | --- | --- | --- |
| Canvas / surface / raised | `#FBFBF9` / `#F1F2EF` / `#FFFFFF` | `#141715` / `#1E2220` / `#262B27` | Page, grouped controls, sheets |
| Text / muted text | `#202521` / `#626C65` | `#F1F4EF` / `#ACB6AD` | Main labels, secondary information |
| Divider / control outline | `#E0E4DF` / `#707B72` | `#353D36` / `#89978C` | Decorative separator, boundary needed to identify a control |
| Success / warning / danger | `#246B4E` / `#805B1E` / `#A33E37` | `#9BD2B4` / `#EED099` / `#EFAAA2` | Confirmed operation, action needed, destructive action or error |

| Receipt | Light ink / surface | Dark ink / surface | Apply to |
| --- | --- | --- | --- |
| Verified save | `#246B4E` / `#E8F2EB` | `#9BD2B4` / `#21372A` | **Saved to Veil** text and checkmark, the file-import receipt mark and completed transfer mark, in every accent. |

| Accent | Light ink / selected surface | Dark ink / selected surface | On a filled button in dark mode |
| --- | --- | --- | --- |
| **Teal** | `#146653` / `#E8F0EB` | `#92CEB3` / `#273A30` | `#122B20` |
| **Blue** | `#2B5E91` / `#E9EFF8` | `#9DC4F2` / `#26364B` | `#172C43` |
| **Violet** | `#6E50A1` / `#F0EBF8` | `#C6B0EB` / `#372D48` | `#2E2142` |
| **Rose** | `#944659` / `#F8EBEE` | `#E7A7B8` / `#432D36` | `#351D28` |
| **Amber** | `#86551C` / `#F6EFDF` | `#E4BD82` / `#403728` | `#342716` |
| **Graphite** | `#4F5D58` / `#E9EDEB` | `#C0CBC5` / `#333C37` | `#222E27` |

White is the label color for every filled light-mode accent button. The token file includes status fills and translucent overlays. Use an opaque or sufficiently dark backing under viewer controls over arbitrary imagery. Validate those overlays over both white and black photos. Screen-reader labels, text and shapes communicate status alongside color.

<a id="production-review-type-chips-and-layout"></a>

#### Type, chips and layout

Use the iOS system font through native text styles (SF for typical Latin text) and the Android default sans-serif (normally Roboto). Use system monospace only for text-file previews where alignment matters. Platform fallback handles other scripts. The numbers below are recommended native defaults at standard text size. On iOS scale named styles with Dynamic Type. On Android honor font scale in sp. Allow rows to grow and preserve system Bold Text. [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography) · [Android touch targets](https://developer.android.com/guide/topics/ui/accessibility/apps) · [Apple buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)

| Role | Size / line height | Weight |
| --- | --- | --- |
| Welcome title · page title · sheet title | 32/38 · 26/32 · 22/28 | 700 · 600 · 600 |
| Body · row label · primary action | 16/24 · 16/22 · 16/22 | 400 · 500 · 600 |
| Filter chip · supporting detail | 14/20 · 14/20 | 500 or 600 selected · 400 |
| Caption · bottom navigation | 12/16 · 12/16 | 500, active tab 600 |

- **Home filter chips.** Fixed order **All · Photos · Videos · Files**. One active choice, initially All. Each has a 16-unit icon, 4-unit icon gap, 10-unit horizontal inset, 36-unit minimum visible pill and 4-unit gap to its neighbor. Active uses accent ink, soft surface, 1.5-unit accent outline and semibold text. Resting uses muted text on canvas. Press uses surface feedback, then commits the selection once. Expose selected state to VoiceOver/TalkBack. Keep filter icons, labels and focus visible at narrow widths. Wrap to a second row at large text before any label clips.
- **Date chip.** Show the active date only when one is applied. Text plus a bounded close glyph is one accessible clear action. Preserve the query and media type when clearing only the date. The calendar and grid density live inside Gallery options.
- **Tabs and switches.** Exactly one destination is active. Add is an action. Use the same inactive color for the other navigation items. A switch exposes its value to assistive technology. An inaccessible setting may offer contextual recovery when the OS can grant it.
- **Rows and icons.** Start with 16-unit page insets, 24 between sections, 8 between rows and a 2-unit gallery gutter. Use minimum 52-unit rows and a 48-unit primary action. Touch targets are at least 44×44 pt on iOS and 48×48 dp on Android. A folder destination row reserves 22 units for its icon and 14 for its chevron. Directory folder artwork measures 52 × 38 at default text size, with the count centered in the folder body and a 5-unit gap above the name. The directory wraps names and scales its columns with text size. File, folder and source menus use 52-unit transparent rows and thin dividers. Let the middle label wrap. Bound every decorative SVG or native glyph so it cannot expand an action or success mark.
- **Keyboard and assistive technology.** Use a 2-unit focus indicator; restore focus to the invoking control on dismissal and the prior item on Back. A sheet owns focus until dismissed. Test maximum supported text, long filenames, RTL and a small device with a home indicator or gesture navigation. Keep the destructive action distinct in wording, placement and accessible name. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

<a id="production-review-motion-contract"></a>

### Motion contract

Keep the active-file preview and welcome sequence. I recommend a quicker sheet and viewer transition in native builds and dropping the stagger on every picker row. Action menus in the HTML slide in from the bottom in 240 ms and slide out in 160 ms. Other sheets enter in 310 ms. The thumbnail-to-viewer flight takes 370 ms. The values below are proposed release defaults for app-owned motion. Let OS pickers, purchase prompts and authentication use their own native transitions.

| Interaction | Timing and trigger | Reduced Motion / interruption |
| --- | --- | --- |
| Press, chip, viewer toolbar | 100 ms press feedback, 160 ms chip or toolbar transition. Commit once. | Apply the final state immediately. Announce a user selection once. |
| Sheet and media viewer | Sheet in/out 240/160 ms. Viewer in/out 280/220 ms. Use the token enter/exit curves. A swipe follows the finger. | Use immediate presentation with focus restoration. Cancel or reverse superseded transitions. Release any thumbnail overlay on lock or account change. |
| Import | Keep the current file upright inside a 42-unit preview. The 2-unit ring rotates once per 1,350 ms on upload or verification. Swap thumbnail over 200 ms when the active item changes. Use a video poster or a document format badge. | Static ring and readable phase. Stop motion on pause, offline, error, completion and backgrounding. Home shows generic progress for an import into a folder. The filename and preview belong to the unlocked destination or explicit Transfers view. |
| Progress and completion | Interpolate the real byte count over at most 180 ms. Verifying drops the percentage. A 180 ms success mark follows the terminal result. A missing permission exposes the actual recovery action. | Never synthesize progress to fill time. Announce meaningful phase changes, keep focus mounted and suppress repeated announcements for percent ticks. |
| Welcome | One scene every five seconds, 400 ms transition. Account buttons stay fixed. | With Reduced Motion, active assistive navigation or backgrounding, stop auto-advance. Swipe or use an accessibility action to advance. No visible play/pause panel. |
| Privacy interruption | Native concealment is immediate, **0 ms**. Stop playback, blank private surfaces and clear the thumbnail transition before the OS snapshot. | Identical behavior in every motion mode. A private frame must never fade away after lock. [Apple scene backgrounding](https://developer.apple.com/documentation/uikit/uiscenedelegate/scenedidenterbackground(_:)) · [Android secure windows](https://developer.android.com/security/fraud-prevention/activities) |

<a id="production-review-security-and-implementation-review"></a>

### Security and implementation review

**Customer promise.** Use “encrypted cloud storage with account recovery.” An impostor without an authorized session, another Veil customer and a bystander viewing a locked phone are three different risks. Authorized Veil recovery/verification services have decryption capability under the current design. A person who can satisfy the configured unlock or recover the account can gain access. A recipient can keep an exported copy. Privacy copy needs to say this plainly. Provider-blind end-to-end encryption would require different key custody and recovery decisions before implementation. [KMS envelope encryption](https://docs.cloud.google.com/kms/docs/envelope-encryption) · [OWASP mobile security verification](https://mas.owasp.org/MASVS/)

| Boundary | Concrete requirement | Release evidence |
| --- | --- | --- |
| Identity and account recovery | Better Auth owns email code/Apple/Google sessions. The API binds the verified subject to an immutable account and checks live device session, account and ownership at every file, move, read-grant, billing and delete operation. Rate-limit and expire one-use codes. Require fresh proof for destructive account actions. | Use two accounts on one phone and two phones on one account. Stale sessions or another account’s identifiers reveal no content. Delayed work resumes only for its initiating owner/device. Record the revocation window for issued reads and offline cache. |
| Stronger account access | Add the reviewed production passkey/second-factor and recovery flow without treating the device PIN as a cloud credential. Credential linking requires fresh existing-account proof; support cannot bypass it. | Test factor enrollment/loss, credential changes, replay, similar emails, compromised-mailbox assumptions, new-device alerts and recovery without reviving erased content. Record the actual fallback risk. |
| Local lock and sensitive surfaces | Use device-bound Keychain/Keystore access for local keys. Keep the local lock independent of cloud sign-in. Store persistent attempt counters and use reviewed verification; a PIN/pattern alone is insufficient as a file-encryption key. Close the gallery database and clear readable media on lock. Block rendering until local authorization succeeds. Keep background work limited to protected ciphertext and opaque checkpoints. | Test reboot, interrupted pattern, unavailable sensors, OS snapshot timing, screen reader, cleared preview cache, and an account switch with pending captures. Verify `PRAGMA cipher_version` on both signed builds before private writes and verify a normal SQLite reader cannot read the fixture store. [Expo SQLCipher](https://docs.expo.dev/versions/latest/sdk/sqlite/#sqlcipher) · [Android Keystore](https://developer.android.com/privacy-and-security/keystore) |
| Encryption and service access | Use the core handoff’s reviewed streaming AEAD candidate, unique key per resource version, bound associated data, KMS-wrapped keys, private R2 objects and expiring access grants. Separate key administration, file verification and account-serving privileges. Keep data keys out of JS state, logs and URL strings. | Cross-platform read/write and authenticated random seek, rejection of truncated/corrupt resources, bounded memory on large video, rotation and restore. Tink’s Objective-C binding lacks Streaming AEAD. Prove the C++ bridge before committing to the format. [Tink support matrix](https://developers.google.com/tink/supported-key-types) · [Streaming AEAD](https://developers.google.com/tink/streaming-aead) |
| Ingestion and billing | FastAPI authorizes and reserves bytes in PostgreSQL. The Cloudflare Worker enforces a bounded part grant, then streams ciphertext to R2. A verifier publishes only after validating the sealed object and complete manifest. Store webhooks and callbacks reconcile an authoritative entitlement. | Retry after timeout, two finalizations, cancel vs. commit, expiry during verify, two last-byte reservations, repeated billing events. Expect one file/version and one ledger charge. Enforce the 20 GB decimal per logical item limit across all required components. [R2 multipart uploads](https://developers.cloudflare.com/r2/objects/upload-objects/) |
| Files, previews and exports | Render supported passive content in constrained native viewers. Unknown, oversized-to-render or malformed files get a type/size view and deliberate export. Exclude private names, photos, account details, tokens, URLs, file contents and keys from diagnostics and push. | Seed an identifiable synthetic filename and image. Inspect app-switcher frames, crash envelopes, OS backups, notification text, share staging and public media indexes. Clear temporary exported copies on cancellation, handoff and next-launch cleanup. |
| Loss and erasure | A cloud receipt alone cannot prove recovery from loss of a stored object. Restore matching file bytes, metadata and keys from a separately recoverable source in staging. Maintain an erasure ledger across restores. The authoritative UTC trash deadline is 30 days. | Recover a missing object on a fresh phone, replay erasures before reopening reads, confirm a previously deleted file stays gone. Record media coverage, restore window, data-loss tolerance and backup expiry with the owner. Keep unproven source classes copy-only. |
| Expired paid libraries | Apply the separate verified 90-day deadline, required notice history, renewal reconciliation and holds before automatic cloud-content erasure. Sole local pending captures are outside automatic cloud purge. | Advance staging server time through every notice and deadline, hold failed/late notices and unknown store state, race renewal against purge and restore tombstones. Verify primary/backup milestones separately. |

<a id="production-review-stack-and-code-ownership"></a>

### Stack and code ownership

Keep React Native + TypeScript and Expo development builds. The app needs native pickers, playback, protected storage and OS consent, and a shared codebase makes sense for this team. Keep the existing backend split. The expensive path to measure is a large video’s encryption, transfer, verification read and playback. An additional queue service or a second object-store provider adds work before that bottleneck is measured.

| Owner in code | Technology and boundary | Code review question |
| --- | --- | --- |
| Mobile UI | React Native, React Navigation, Gesture Handler, Reanimated. Build shared text, icon button, filter chip, sheet, transfer row and media tile components backed by the tokens. Local typed selectors manage presentation. | Does a progress tick re-render every visible thumbnail? Does a reusable component know about billing, keys or storage providers? Keep those operations at the feature boundary. |
| Native adapters | PhotoKit/PhotosPicker, background URLSession, AVPlayer/AVFoundation, Keychain and LocalAuthentication on iOS. Photo Picker/MediaStore, Storage Access Framework, platform transfer jobs, Media3 and Keystore/BiometricPrompt on Android. | Can an adapter distinguish a copy, verified full original, denied consent and an ambiguous OS result? Document the degraded path on each supported OS. |
| Mobile persistence | SQLCipher-backed SQLite for account-scoped metadata and sync cursors. Encrypted app-private files for previews. Separate protected journal and sources for pending transfers. | Can cache eviction or sign-out discard the sole pending camera original? Does fresh sign-in bind it to the correct account before resume? |
| API and auth | FastAPI, Pydantic, SQLAlchemy, Alembic, Neon PostgreSQL on the app side. Better Auth/Node and Resend own sign-in and mail. Generate TypeScript API types from versioned OpenAPI. | Can the app set a paid entitlement, an owner ID, or a verified state by writing a UI flag? Write authority belongs to the authenticated service. |
| Data plane and jobs | Render hosts API, auth, Python worker and cron. A Cloudflare Worker streams authorized encrypted parts into R2. Google Cloud KMS wraps keys. PostgreSQL stores the quota ledger, jobs, leases, sync and outbox. | Are retries idempotent, uploads bounded and pending cleanup recoverable? Compare P95 verification wait and cost per verified GB at representative concurrency before adding services. |
| Billing, release and telemetry | StoreKit 2 / Play Billing via react-native-iap, server-side reconciliation, GitHub Actions, TestFlight, Play internal testing, pytest, React Native Testing Library, Maestro and redacted Sentry. | Can a fresh checkout reproduce the signed-candidate inputs? Do telemetry and PR attachments contain only synthetic fixtures or opaque operational IDs? |

**Rules for Claude’s implementation.** Keep screens, derived display state and OS adapters in their owning feature. A screen dispatches an intent such as `requestMove`; the API/worker owns upload commit and quota, and the originating device owns the OS consent result. Represent the upload phase and the source-removal phase as separate typed states. Generate network DTOs from OpenAPI and map typed service errors to user actions in one place. Use stable IDs and revisions for moves. Never use a filename as identity. Scope async work by account, session and operation, cancel obsolete callbacks, and reject stale results on return. Migrate persisted state transactionally. Keep fixture providers, fake timers, fixed OTPs and review routes in test-only entry points.

Use the core handoff's [preservation/preview/removal matrix](#core-contract-preservation-preview-and-source-removal-matrix) and [pinned evidence gates](#core-contract-pinned-feasibility-and-evidence-gates) as the build checklist. Preserve bytes independently of preview support. Keep unsupported or unproven original classes copy-only; do not add another broad file-support claim from a single passing fixture.

The prototype retains layered renderer fallbacks. Port behavior through the user-visible entry point and current interaction tests rather than copying an earlier template in isolation. Trash time comes from each authoritative deadline; never hard-code a remaining-day label. In the native app, give each route one renderer and each decision one owner. Keep `contracts/openapi.json` and `mobile/src/api/generated.ts` generated together. A storage-full screen, checkout sheet and Settings plan row should read the same product-pricing result. Put the token resolver in the mobile theme package. Repeated screen-local hex values or separate copies of transfer rules are review failures.

Pin one compatible Expo/RN/native package set with lockfiles and native build settings. Record actual versions and minimum OS after building both release configurations. Reuse the existing database and job model, aggregate logs by phase and opaque run ID, benchmark in release mode and document the first measured bottleneck. Use independent review for crypto, access policy and original-removal code. [React Native performance](https://reactnative.dev/docs/performance) · [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)

<a id="production-review-build-order-and-sign-off"></a>

### Build order and sign-off

| Order | Build and test | Pass condition |
| --- | --- | --- |
| 1. Design and native shell | Implement semantic theme and text roles, folder picker, Home, Add, viewer, lock shield and reduced motion with synthetic data. | Reproduce the one-folder case, largest text, both themes, all six accents and screen-reader navigation. Capture layouts from physical devices; record any intentional differences from the reference. |
| 2. Original-recovery path | Sign in on two different physical platforms. Select a generated photo and a large video together. Interrupt, restart, verify, deny source removal, export on phone B, then explicitly retry on phone A. Repeat with platforms reversed. | Byte-for-byte match per original resource. One file and one charge per item. A declined or ambiguous removal cannot mark the move complete. Test a missing destination and a revoked or edited source. |
| 3. Payments and lifecycle | Use both store sandboxes and all four products, including initial batch-capacity offers, delayed approval, cancellation, expiry, restore and account changes. Exercise 30-day Trash, 90-day expired-library notices/holds/renewal, device revocation, explicit erasure and backup restoration. | An unpriced/unfittable offer cannot open checkout. Pending approval resumes once. Record source, file, ledger and access outcomes after interruption; a timely verified renewal prevents automatic content erasure. |
| 4. Performance and accessibility | Seed 10,000 synthetic mixed items on the oldest supported iPhone and a named midrange Android. Get at least 40 cached unlock-to-grid runs per device per connectivity condition. Repeat the scroll/viewer-return script with an upload active. | Target p95 ≤1.0 s to tappable cached thumbnails both online and offline; at 60 Hz target ≥99% on-time frames. Browse fetches zero original-file bytes. Verify cache and memory bounds, large text and spoken focus order. These are targets awaiting native measurements. |
| 5. Release | Run the source-loss, cross-account privacy, independent security and restore drills. Complete real store, support and privacy configuration. Start with a controlled cohort. | Record build, commit, devices, synthetic fixture IDs, method, expected/observed results, reviewer and any pending gate. Release requires an owner decision. A failed recovery drill keeps the affected removal path disabled. |

**Quick verification of this packet.** From the extracted folder, run `node tests/run.cjs` and `node tests/check-design.cjs` using Node 22 or newer. Record check totals, measured contrast minima and outcomes from the current output. Do not copy historical counts into a release claim. The suites exercise browser contracts and token consistency; contrast over photographs, real text shaping, native performance and device/cloud security need their own evidence. Use signed builds and independent review for release claims. [WCAG minimum contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [OWASP MASVS](https://mas.owasp.org/MASVS/)

---

<a id="team-workflow"></a>

## 6. How the team ships Veil

Veil stores private photos, videos and files that people may remove from their phones. Our first engineering milestone is to prove that someone can move a photo into Veil and get the original back on another device.

This packet supplies the prototype and contracts. Production code, real provider setup, signed native evidence and independent review are pending. Use [Delivery status, first assignment and owners](#delivery-status) for the first assignment, owner/input register and evidence state. Keep one implementation repository; do not mistake the portable HTML suite for deployed-service or native-device validation.

<a id="team-workflow-set-up-before-the-team-starts"></a>

### Set up before the team starts

| Decision | Starting setup |
| --- | --- |
| Company ownership | Use company-owned GitHub, hosting, storage and app-store accounts. Invite people individually and require two-factor authentication. Name two GitHub organization owners and document who can recover each provider account. Give developers staging access by default. Limit production and signing access to the people who release the app. |
| Code and planning | Use one private GitHub Team repository for the React Native app, FastAPI service, workers, sign-in service and deployment configuration. Track work in GitHub Issues. Give each issue an owner, a reviewer and one observable result. |
| Development | Use each developer’s laptop. Keep a short setup guide, pinned tool versions, example configuration and synthetic test files in the repo. A new hire should be able to run the app and tests without production credentials. Use Codespaces individually when it solves a setup problem. |
| Review | Protect `main`, including for admins. Require one independent approval and passing checks, dismiss stale approvals and block force-pushes. Require code-owner review for authentication, encryption, source deletion, billing and release workflows. Assign a backup reviewer for each area. |
| Environments | Use local development and one shared staging environment. Run staging services on Render, PostgreSQL on Neon and private media storage on R2. Keep staging and production databases, buckets, key material and credentials separate. Seed staging with generated media. |

<a id="team-workflow-how-a-change-gets-to-users"></a>

### How a change gets to users

1. **Open a small pull request.** Describe what the user will experience and how the reviewer can reproduce it. For a UI change, attach a short recording using test media. Show a failure or interruption when it changes the experience.
2. **Run fast checks on every pull request.** GitHub Actions runs TypeScript checks, mobile component tests, Python linting and pytest against PostgreSQL. Check that the mobile API client still matches the server contract. Enable Dependabot and run the open-source Gitleaks CLI in CI. Pull request jobs get read-only permissions and test credentials.
3. **Merge to staging.** Squash-merge approved changes. Deploy backend changes to staging and run a smoke test against the deployed version. Build signed mobile candidates for native changes and release testing. Use TestFlight on iPhone and Play internal testing on Android. A temporary backend for a single PR is useful when two changes genuinely need isolation.
4. **Approve a specific release.** A release lead opens a small release PR identifying the exact backend image digest or mobile build number that passed staging. A second person approves the exact versions and reviews the evidence for each changed deployable, including the gateway or database migration when applicable. Verify the independent security/recovery gates, all four price mappings, the 90-day retention notice/reconciliation gates and the funded cost case. Promote the tested backend image by digest with production configuration. For mobile, record both the tested build and its target environment. A build pointed at staging stays internal. Test the signed production-configured candidate with a synthetic account before an authorized operator selects that exact build for store release.
5. **Watch the rollout.** Track upload verification failures, stalled transfers and crashes using opaque identifiers. Keep filenames, thumbnails, signed URLs and session recordings out of telemetry. Keep the previous backend image available and use backward-compatible database changes. For a faulty mobile release, halt the rollout and prepare a corrected build. Keep a server-controlled switch that disables source removal for installed versions.

<a id="team-workflow-first-release-exercise"></a>

### First release exercise

Run the [10,000-item gallery and two-phone move](#core-contract-native-gallery-performance-and-first-two-phone-build) on signed iOS and Android candidates. Record observed results for the team.

| Try this with generated media | Evidence the reviewer should see |
| --- | --- |
| Interrupt a video upload, then resume it | The phone retains the original. The completed upload appears once and consumes quota once. |
| Move a photo, then decline the system’s removal prompt | Veil offers removal only after verification. Declining leaves both copies intact. A second signed-in device can download the full original, with matching bytes. |
| Confirm a move, then recover the photo on a second phone | On phone A, approve removal after verification and check that only the selected original leaves the main Photos library. On a freshly signed-in phone B, download the cloud original, compare its bytes with the fixture and confirm one file ID and one quota charge. Repeat with iOS and Android as the originating phone. |
| Sign in as a different account | The second account cannot list, preview or download the first account’s file, including through a direct API request. |
| Restore staging from backup | In separate drills, recover a lost metadata record and a deliberately missing media object using the selected recovery path. Decrypt and compare the original bytes. Replay erasures before serving traffic and verify an erased fixture stays inaccessible. |
| Run paid expiry and timely renewal | Advance staging time through the 90-day window, notices and deadline. A renewal effective before the deadline cancels purge even if its webhook arrives late. Failed/late required notices or unavailable store reconciliation hold destructive work for retry/operator review. Read/export remains available within the window; cloud purge never silently discards a sole pending local capture. |
| Exercise account takeover boundaries | Prove the production strong-factor/recovery path, fresh proof for credential changes, session revocation, cross-account isolation and independent key/access review. Keep fixture OTPs out of production. |
| Stop an unsafe move path | Flip the audited server control that stops new original-removal authorizations by version/source class while permitted reads continue. Confirm issued/expired intents and recovery jobs reconcile; rehearse the previous compatible backend and restore runbooks. |

Record the iOS and Android build numbers, phone models and results on the release PR. Keep a short rollback and restore procedure someone other than its author has successfully followed.

<a id="team-workflow-spend-deliberately"></a>

### Spend deliberately

Five paid GitHub Team seats at the listed **US$4 per user per month** cost **US$20 per month**. The plan includes 3,000 Actions minutes per month. Budget separately for hosting, database backups, storage, key management, mobile builds, developer programs and usage beyond allowances. Put billing alerts on each service as you enable it. [GitHub pricing](https://github.com/pricing)

Treat those vendor figures as planning inputs to re-check, not live verified quotes. The confirmed catalogue is 100 GB $6.99/month or $49.99/year and contextual 200 GB $9.99/month or $69.99/year. Use the core handoff's four-product cost scenarios. Include separately recoverable media, 90 days of expired paid storage, notice/reconciliation holds and the annual-service reserve. Activate no paid production cohort until the owner accepts a measured sustainable plan or a funded loss case. Engineering must not quietly weaken recovery or retention to meet the budget.

Team supports protected branches and code ownership in a private organization repo. GitHub’s required deployment reviewers on Team are limited to public repositories, and native merge queues for private repositories require Enterprise Cloud. The release PR supplies an independent approval within the Team plan. [Protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Deployment reviewers](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) · [Merge queues](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)

Dependabot alerts and updates are available in private repos. GitHub’s private-repo secret scanning and CodeQL code scanning are paid add-ons. Start with Dependabot and the Gitleaks CLI. Rotate any exposed secret. [GitHub security plans](https://github.com/security/plans) · [Gitleaks CLI](https://github.com/gitleaks/gitleaks)

Defer paid AI review and per-PR hosting until the team can identify the delay each would solve. If you adopt AI review, make it advisory, restrict it to source diffs and approved synthetic fixtures, and set a spending limit. Keep human approval for release and privacy-sensitive changes.

---

<a id="regression-checks"></a>

## 7. Prototype regression checks

From the extracted project folder, run the following command with Node.js 22 or newer. The runner uses built-in Node modules and reads the adjacent `veil-prototype.html`.

```sh
node tests/run.cjs
node tests/check-design.cjs
```

Record the suite/check counts and outcomes from the current output. Node prints the name and stack trace for each failed check and exits with a nonzero status. The tests run offline with in-memory accounts, media, store responses, clocks and device state. No account, package installation or service connection is required. Run both commands; a successful interaction run alone does not establish token consistency.

| Area | What the checks exercise |
| --- | --- |
| Settings | Full-page routes and accessibility, backup permission transitions, per-device backup timestamps, revocation, biometric opt-in and reauthentication, exact store quotes, notification categories, contact drafts, account-deletion receipts and public web entry |
| Files, sessions and notifications | Files imports, incoming shares, private camera staging, preview cache, verified device revocation, notification privacy, basename editing, original suffix handling, confirmed downloads with exact PDF bytes, viewer action sheets |
| Accounts and trash | Account isolation, verification and retry, offline queues, restore and the separate 30-day Trash deadline |
| Home and folders | First catalogue online and offline, retry on reconnection, known-empty and populated offline snapshots, late replies after lock, revocation or account switch, dedicated Folders page, counts across moves, trash and restore, two-level Back navigation, Home with all items filed, three import sources from every Add entry, Home-grid selection from Folder options, mixed selections across search and filters, returning to the originating folder on move or cancel, and invalidation on lock or a changed destination, root-only browsing, global search, available folder destinations for single and mixed-location moves, folder-aware imports across interruptions, restored location and quota invariants |
| Backup and source removal | Verified matching originals, cancellation, mixed picks, denied removal, removal-only retries, cellular moves alongside waiting automatic backups, and quota |
| Transfer feedback | Active-item previews, byte-weighted progress, verification at 100%, success receipts across six accents and two themes, failures, explicit retries, lock concealment, bottom-sheet entrance and dismissal, and reduced motion |
| Size limits | The decimal 20 GB boundary, queued and automatic uploads, incomplete compound assets |
| Subscriptions | All four monthly/yearly products, initial selection and full-100-GB eligibility for contextual 200 GB, checkout outcomes, resumable selections, store ownership and restoration |
| Expired paid storage | Simulated verified effective expiry, fixed UTC 90-day deadline, notices at expiry and 30/7/1 days before it, read/export in the window, timely renewal cancellation, notice/store-reconciliation holds and scheduled cloud-erasure state with pending local captures preserved |
| Sign-in and lock | Neutral entry, PIN unlock, pattern setup and unlock on lift, canceled strokes, retry, keyboard entry, credential changes and recovery, sensor-specific options, and account isolation |
| Playback and inactivity | Foreground audio/video, pause and stall timeouts, session revocation and immediate removal of active thumbnail transitions on lock or sign-out |
| Mixed imports and checkout | One media picker, account/device isolation, preflight, pending store approval, relaunch, exact-once reservation, source revalidation and explicit cancellation |
| Home Screen icon | Six labeled choices, draft and applied icons, device scope, account and accent independence, and handling unsupported devices or failed changes |

Gallery checks also cover bounded cloud-folder-move Undo: an eight-second offer, atomic restoration of prior locations, revision/folder conflict rejection, replacement by later moves and invalidation at session/privacy boundaries. These are browser contracts; native Undo still needs an authenticated backend transaction and actual-device evidence. It never reverses source removal or changes stored bytes/quota.

The runner executes the HTML’s inline script inside a Node VM. Its small DOM adapter dispatches events and inspects generated markup. Use browser and physical-device acceptance testing for layout, assistive technologies, actual playback, permission prompts, background transfers, deletion, push delivery, native billing and cloud integrity.

The second command validates the adjacent design token file and the visual reference and prints its current measured color-pair results. Run it after changing a palette or surface. The embedded JSON block named `design-tokens` in the visual reference is a copy of `veil-design-tokens.json` for offline viewing. Keep those two representations equal.

Required staging tests use actual provider/store state, durable jobs, notice delivery and server time. They must prove renewal-vs-purge serialization, safe holds when mandatory notices fail or store state is unknown, verified physical cleanup and restoration with deletion tombstones replayed. The portable fixture suite cannot prove those outcomes, an independent audit, native source preservation or a 20 GB device round trip. Record each gate in [Delivery status, first assignment and owners](#delivery-status).

---

<a id="validation-evidence"></a>

## 8. Veil revision 2 validation

Validated December 10, 2026. This record covers this browser prototype and handoff packet. Native apps, backend services, delivered email, store transactions, encryption, source removal, physical erasure and independent security review remain pending implementation evidence.

<a id="validation-evidence-confirmed-decisions-implemented-in-this-revision"></a>

### Confirmed decisions implemented in this revision

| Product | Monthly | Yearly |
| --- | ---: | ---: |
| 100 GB | US$6.99 | US$49.99 |
| Contextual 200 GB upgrade | US$9.99 | US$69.99 |

The 200 GB offer appears for an eligible existing 100 GB customer when full, or when the chosen batch cannot fit 100 GB but fits 200 GB. Choosing an offer changes no entitlement. Annual checkout shows the full annual charge. Real storefront amounts still require localized store quotes.

The expired-library window is 90 days from verified effective paid expiry, after any paid period or store-granted grace. The modeled notice schedule is expiry and 30/7/1 days before the deadline. Failed or late notices hold destruction for their full warning intervals. Renewals effective before the deadline preserve the library even when their verified event arrives late while cleanup is still pending. Purchases effective after the cutoff start a new library. A cleanup hold does not silently extend cloud access. Protected pending local captures remain separate.

<a id="validation-evidence-portable-checks"></a>

### Portable checks

Executed with Node.js v24.22.3. From the packet root, with Node.js 22 or later:

```sh
node tests/run.cjs
node tests/check-design.cjs
node tests/check-packet.cjs
```

| Check | Observed result |
| --- | --- |
| Interaction regression suite | 212 tests passed in 13 suites; no failures, skips or cancellations. |
| Design tokens and visual-reference parity | Passed. |
| Tested opaque contrast pairs | 102 passed; minimum text pair 4.85:1, control-outline pair 3.92:1. |
| Packaged-file integrity | Checked against SHA-256/length manifest after packaging. |

New coverage includes annual 200 GB purchase/cancellation/failure, exact product quotes, pending approval/restart/restore, store/account isolation, guarded folder Undo, fixed expiry deadlines, notice retries, delayed timely renewals, post-cutoff purchases, offline/unknown expiry, local pending-capture preservation and valid zero-byte files.

<a id="validation-evidence-rendered-browser-smoke-checks"></a>

### Rendered browser smoke checks

Chrome headless used explicit mobile viewport emulation. Default-width cases use 406 CSS px; narrow cases use 320 CSS px. Enlarged-text cases set the root text size to 200%, without capping the scale. The external review scaffold was hidden, and shipped review controls selected each state. See `validation/browser.json` for the actual browser version and `validation/metrics.json` for measurements.

| State | Width / text scale | Screenshot |
| --- | --- | --- |
| Populated Home | 406 / 100% | [Gallery](validation/screenshots/gallery.png) |
| Settings | 406 / 100% | [Settings](validation/screenshots/settings.png) |
| Welcome | 406 / 100% | [Welcome](validation/screenshots/welcome.png) |
| Folder directory | 406 / 100% | [Folders](validation/screenshots/folders.png) |
| Dark mode, rose accent | 406 / 100% | [Appearance](validation/screenshots/appearance.png) |
| Launcher icon choices | 406 / 100% | [Icons](validation/screenshots/icons.png) |
| 100 GB yearly offer | 406 / 100% | [100 GB yearly](validation/screenshots/100-yearly.png) |
| 200 GB yearly checkout | 406 / 100% | [200 GB yearly](validation/screenshots/200-yearly.png) |
| Seven-day retention warning | 406 / 100% | [Warning](validation/screenshots/retention-warning.png) |
| Retention ended, cleanup scheduled | 406 / 100% | [Retention ended](validation/screenshots/retention-ended.png) |
| Narrow gallery | 320 / 100% | [Narrow gallery](validation/screenshots/small-gallery.png) |
| Enlarged Settings | 320 / 200% | [Large Settings](validation/screenshots/large-settings.png) |
| Enlarged upgrade sheet | 320 / 200% | [Large plan](validation/screenshots/large-plan.png) |
| Enlarged pattern lock | 320 / 200% | [Large pattern](validation/screenshots/large-pattern.png) |
| Enlarged welcome | 320 / 200% | [Large welcome](validation/screenshots/large-welcome.png) |
| Enlarged Appearance | 320 / 200% | [Large Appearance](validation/screenshots/large-appearance.png) |
| Enlarged retention warning | 320 / 200% | [Large retention](validation/screenshots/large-retention.png) |

Recorded checks: no page script errors, no measured horizontal overflow in visible panels, no visible button/input outside the app's horizontal bounds. Enlarged sheets and pages can scroll; wrapping and additional vertical scrolling are expected. Screenshots were visually inspected for principal states. This smoke check does not establish all keyboard sequences, assistive-technology behavior, native Dynamic Type/font scaling, OS prompts or media-decoder compatibility.

To reproduce manually, open `veil-prototype.html`, choose the listed review state, and use browser device emulation at the stated width. For upgrade checkout choose Storage full, Upgrade to 200 GB, Yearly, then continue to the confirmation screen without confirming purchase. For Appearance choose Settings, Appearance, Dark and Rose. Use the browser's text-size controls or a 32 px root size for the enlarged layout check.

<a id="validation-evidence-production-gates-remain-explicit"></a>

### Production gates remain explicit

Use [Delivery status, first assignment and owners](#delivery-status) and the core handoff for pinned native feasibility, two-phone original recovery, real auth/billing/notice delivery, independently reviewed keys and access control, source-removal consent, missing-object restoration, backup expiry and release evidence. The confirmed annual prices require the documented utilization/recovery/expired-storage funding model before paid launch; a passing prototype does not prove margin or demand.
