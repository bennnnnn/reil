# Veil

Veil is a subscription cloud library for original photos, videos and files. This first native slice implements Welcome, Create account and Sign in from the supplied design. The signed-in local library uploads files from the iOS Files picker into account-scoped storage on this Mac. Home shows the uploaded media in the prototype’s dated gallery, with search and filters. [Watch signup, upload and returning login on iPhone](docs/evidence/iphone-16-pro-max/signup-upload-login.mp4). The separate recovery check handles a known synthetic photo/video pair. Email signup and returning sign-in use Better Auth and a delivered six-digit code. See the [auth service setup](services/auth/README.md) to run the simulator with its local test inbox or configure Resend. Cloud uploads, subscriptions and removal of originals are pending.

The [implementation handoff](design/handoff.md), [interactive prototype](design/veil-prototype.html) and [current evidence](docs/evidence.md) describe the intended product and completed checks. Codex follows the [repository instructions and review rules](AGENTS.md).

## Run the native app

Use Node 26.0.0, pnpm 9.15.9 and the checked-in native projects. The local iOS build uses Xcode 26.5, Ruby 4.0.4 and CocoaPods 1.16.2. Android uses JDK 17 and the checked-in Gradle wrapper. Install the Android SDK and NDK requested by Gradle.

```sh
git clone https://github.com/bennnnnn/reil.git
cd reil
git switch feat/native-foundation  # until the first PR lands
cd apps/mobile
npm install --global pnpm@9.15.9
pnpm install --frozen-lockfile
(cd ios && bundle install && bundle exec pod install --deployment)
pnpm ios --device 'Veil iPhone 16 Pro Max'
```

Create the simulator once in Xcode → Window → Devices and Simulators. Choose iPhone 16 Pro Max, the installed iOS runtime and the name **Veil iPhone 16 Pro Max**. Android can be launched with `pnpm android` after selecting an emulator in Android Studio. Development builds reuse Metro via `pnpm start`.

## Verify a change

Run these commands from `apps/mobile`.

```sh
pnpm typecheck
pnpm test
pnpm bundle
bash scripts/test-iphone.sh
(cd android && ./gradlew :app:assembleDebug -PreactNativeArchitectures=arm64-v8a)
```

The iPhone test script targets the named iPhone 16 Pro Max and saves its XCTest result bundle in `ios/build`. The shared Veil scheme also runs the tests through Product → Test. Each visited screen has an XCTest screenshot attachment. The GitHub Actions workflow runs the mobile checks, scans for secrets, builds Android and attaches the iPhone results.

## Synthetic recovery check

Open **Veil recovery check** from the React Native developer menu. **Stage test pair** reads the bundled PNG and MP4. Quit and relaunch, reopen the check and select **Verify staged originals**. Compare both lengths and SHA-256 values with the evidence table. On iOS, **Select test pair from Photos** opens the system picker and accepts only the supplied pair with matching hashes. You can seed the dedicated simulator with the two originals below.

```sh
xcrun simctl addmedia 'Veil iPhone 16 Pro Max' modules/veil-recovery/ios/Fixtures.bundle/sample.{png,mp4}
```

The development bundle ID is `dev.veil.mobile`. The owner will need to assign production store identifiers before signing. Development fixtures are separate from cloud accounts and the native bridge exposes no deletion operation.
