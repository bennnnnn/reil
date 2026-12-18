import XCTest

final class VeilUITests: XCTestCase {
  private let app = XCUIApplication()

  override func setUpWithError() throws {
    continueAfterFailure = false
  }

  private func capture(_ name: String) {
    let attachment = XCTAttachment(screenshot: app.screenshot())
    attachment.name = name
    attachment.lifetime = .keepAlways
    add(attachment)
  }

  func testWelcomeAndAccountEntry() {
    app.launch()
    XCTAssertTrue(app.staticTexts["Choose what to move"].waitForExistence(timeout: 25))
    capture("Welcome – selection")
    XCTAssertTrue(app.staticTexts["Keep the full original"].waitForExistence(timeout: 8))
    capture("Welcome – verification")
    app.buttons["Page 3 of 3, Decide what stays"].tap()
    XCTAssertTrue(app.staticTexts["Decide what stays"].waitForExistence(timeout: 5))
    capture("Welcome – consent")
    app.buttons["Create an account"].tap()
    XCTAssertTrue(app.staticTexts["Create your account."].exists)
    app.buttons["Continue with email"].tap()
    XCTAssertTrue(app.staticTexts["Enter a valid email address."].exists)
    capture("Create account – validation")
    app.buttons["Back"].tap()
    app.buttons["Sign in"].tap()
    XCTAssertTrue(app.staticTexts["Sign in to continue"].exists)
    XCTAssertFalse(app.buttons["Continue with Apple"].isEnabled)
    XCTAssertFalse(app.buttons["Continue with Google"].isEnabled)
    capture("Sign in – unavailable")
    app.buttons["Back"].tap()
    XCTAssertTrue(app.buttons["Create an account"].exists)
  }

  // The Mailpit API is reachable only on the development Mac. This suite never reads a real mailbox.
  private func readCode(for email: String, excluding previousID: String?) async throws -> (String, String) {
    let base = URL(string: "http://127.0.0.1:4383/api/v1/")!
    for _ in 0..<25 {
      let (data, _) = try await URLSession.shared.data(from: base.appendingPathComponent("messages"))
      let page = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
      for message in page["messages"] as? [[String: Any]] ?? [] {
        guard let id = message["ID"] as? String, id != previousID,
              let recipients = message["To"] as? [[String: Any]],
              recipients.contains(where: { ($0["Address"] as? String) == email }) else { continue }
        let (body, _) = try await URLSession.shared.data(from: base.appendingPathComponent("message/" + id))
        let content = try XCTUnwrap(JSONSerialization.jsonObject(with: body) as? [String: Any])
        let text = try XCTUnwrap(content["Text"] as? String)
        let range = try XCTUnwrap(text.range(of: #"[0-9]{6}"#, options: .regularExpression))
        return (String(text[range]), id)
      }
      try await Task.sleep(nanoseconds: 200_000_000)
    }
    throw NSError(domain: "VeilMailbox", code: 1)
  }

  private func localTestServicesAvailable() async -> Bool {
    do {
      let (_, authResponse) = try await URLSession.shared.data(from: URL(string: "http://127.0.0.1:4381/api/auth/get-session")!)
      let (_, inboxResponse) = try await URLSession.shared.data(from: URL(string: "http://127.0.0.1:4383/api/v1/messages")!)
      return (authResponse as? HTTPURLResponse)?.statusCode == 200 &&
        (inboxResponse as? HTTPURLResponse)?.statusCode == 200
    } catch {
      return false
    }
  }

  private func shapedUploadLinkAvailable() async -> Bool {
    do {
      let (_, response) = try await URLSession.shared.data(from: URL(string: "http://127.0.0.1:4381/__veil_test_link")!)
      return (response as? HTTPURLResponse)?.statusCode == 200
    } catch {
      return false
    }
  }

  @MainActor
  private func chooseSampleFiles() async throws -> Bool {
    func item(_ prefix: String) -> XCUIElement {
      app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", prefix)).firstMatch
    }
    let browse = app.buttons.matching(NSPredicate(format: "label ==[c] 'Browse'")).firstMatch
    XCTAssertTrue(browse.waitForExistence(timeout: 8), app.debugDescription)
    let folder = item("Veil samples")
    let photo = item("Veil landscape")
    if !photo.waitForExistence(timeout: 2) {
      if !folder.exists {
        if browse.exists { browse.tap() }
        if !folder.waitForExistence(timeout: 1) {
          let device = item("On My iPhone")
          if device.exists { device.tap() }
        }
      }
      if !folder.waitForExistence(timeout: 5) {
        app.buttons["Cancel"].tap()
        let closeSources = app.buttons["Close dialog"]
        XCTAssertTrue(closeSources.waitForExistence(timeout: 8))
        closeSources.tap()
        return false
      }
      folder.tap()
    }
    XCTAssertTrue(photo.waitForExistence(timeout: 5), app.debugDescription)
    photo.tap()
    item("Veil clip").tap()
    capture("System Files selection")
    let open = app.buttons["Open"]
    XCTAssertTrue(open.waitForExistence(timeout: 5), app.debugDescription)
    open.tap()
    return true
  }

  private func signOutFromSettings() {
    let button = app.buttons["Sign out"]
    for _ in 0..<6 where !button.isHittable { app.swipeUp() }
    button.tap()
    XCTAssertTrue(app.staticTexts["Are you sure you want to sign out?"].waitForExistence(timeout: 5))
    app.buttons["Sign out"].firstMatch.tap()
  }

  @MainActor
  private func enterPIN(_ digits: String) {
    for digit in digits { app.buttons[String(digit)].tap() }
  }

  @MainActor
  private func testPinEnrollmentAndReplacement() {
    let original = "135790"
    let replacement = "864209"
    app.buttons["App lock"].tap()
    XCTAssertTrue(app.staticTexts["Choose a six-digit PIN"].waitForExistence(timeout: 5))
    enterPIN(original)
    XCTAssertTrue(app.staticTexts["Repeat your PIN"].waitForExistence(timeout: 5))
    enterPIN(original)
    XCTAssertTrue(app.buttons["App lock"].waitForExistence(timeout: 8))
    XCTAssertTrue(app.staticTexts["Settings"].waitForExistence(timeout: 5))
    XCTAssertTrue(app.staticTexts["Enter your current PIN"].waitForNonExistence(timeout: 2))
    capture("PIN enrollment completed")

    app.terminate()
    app.launch()
    XCTAssertTrue(app.staticTexts["Veil is locked"].waitForExistence(timeout: 10))
    enterPIN(original)
    XCTAssertTrue(app.buttons["Home"].waitForExistence(timeout: 8))
    app.buttons["Settings"].tap()
    app.buttons["App lock"].tap()
    XCTAssertTrue(app.staticTexts["Enter your current PIN"].waitForExistence(timeout: 5))
    enterPIN("000000")
    XCTAssertTrue(app.staticTexts["Enter your current PIN"].waitForExistence(timeout: 3))
    enterPIN(original)
    XCTAssertTrue(app.staticTexts["Choose a six-digit PIN"].waitForExistence(timeout: 5))
    enterPIN(replacement)
    XCTAssertTrue(app.staticTexts["Repeat your PIN"].waitForExistence(timeout: 5))
    enterPIN(replacement)
    XCTAssertTrue(app.buttons["App lock"].waitForExistence(timeout: 8))
    XCTAssertTrue(app.staticTexts["Settings"].waitForExistence(timeout: 5))
    XCTAssertTrue(app.staticTexts["Enter your current PIN"].waitForNonExistence(timeout: 2))

    app.terminate()
    app.launch()
    XCTAssertTrue(app.staticTexts["Veil is locked"].waitForExistence(timeout: 10))
    enterPIN(replacement)
    XCTAssertTrue(app.buttons["Home"].waitForExistence(timeout: 8))
    app.buttons["Settings"].tap()
  }

  @MainActor
  func testLocalEmailSignupAndReturningLogin() async throws {
    let localServicesAvailable = await localTestServicesAvailable()
    try XCTSkipUnless(localServicesAvailable, "Requires the loopback auth service and test inbox.")
    let email = "mira+" + UUID().uuidString.prefix(8).lowercased() + "@veil.test"
    var previousID: String?
    var importedFiles = false
    for entry in ["Create an account", "Sign in"] {
      app.launch()
      if app.staticTexts["Veil is locked"].waitForExistence(timeout: 2) {
        enterPIN("864209")
      }
      if entry == "Create an account", app.buttons["Settings"].waitForExistence(timeout: 3) {
        app.buttons["Settings"].tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label BEGINSWITH 'mira+' AND label ENDSWITH '@veil.test'")).firstMatch.exists, "Use the dedicated test simulator with a signed-out account.")
        signOutFromSettings()
      }
      if !app.buttons[entry].waitForExistence(timeout: 3), app.buttons["Back"].exists {
        app.buttons["Back"].tap()
      }
      XCTAssertTrue(app.buttons[entry].waitForExistence(timeout: 20))
      app.buttons[entry].tap()
      let field = app.textFields["Email address"]
      field.tap()
      field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 80))
      field.typeText(email)
      let emailEntered = expectation(for: NSPredicate(format: "value == %@", email), evaluatedWith: field)
      await fulfillment(of: [emailEntered], timeout: 5)
      XCTAssertEqual(field.value as? String, email)
      app.buttons["Continue with email"].tap()
      XCTAssertTrue(app.staticTexts["Check your email."].waitForExistence(timeout: 14), app.staticTexts.allElementsBoundByIndex.map(\.label).joined(separator: " | "))
      capture("Email verification")
      let (code, id) = try await readCode(for: email, excluding: previousID)
      previousID = id
      let codeField = app.secureTextFields["Sign-in code"]
      codeField.tap()
      codeField.typeText(code)
      app.buttons["Continue"].tap()
      XCTAssertTrue(app.buttons["Settings"].waitForExistence(timeout: 14), app.staticTexts.allElementsBoundByIndex.map(\.label).joined(separator: " | "))
      app.buttons["Settings"].tap()
      XCTAssertTrue(app.staticTexts[email].exists)
      app.buttons["Home"].tap()
      if entry == "Create an account" {
        app.terminate()
        app.launch()
        XCTAssertTrue(app.buttons["Add photos, videos or files"].waitForExistence(timeout: 12))
        capture("Signed-in library after relaunch")
        app.buttons["Add photos, videos or files"].tap()
        XCTAssertTrue(app.staticTexts["Import files"].waitForExistence(timeout: 5))
        capture("Import files sheet")
        app.buttons["Photos & videos"].tap()
        let photoCancel = app.buttons["Cancel"].firstMatch
        XCTAssertTrue(photoCancel.waitForExistence(timeout: 10))
        photoCancel.tap()
        let filesButton = app.buttons["Files"]
        XCTAssertTrue(filesButton.waitForExistence(timeout: 8))
        let filesReady = expectation(for: NSPredicate(format: "isEnabled == true"), evaluatedWith: filesButton)
        await fulfillment(of: [filesReady], timeout: 10)
        filesButton.tap()
        importedFiles = try await chooseSampleFiles()
        XCTAssertTrue(app.buttons["Home"].waitForExistence(timeout: 8), app.debugDescription)
        XCTAssertFalse(app.staticTexts["Import files"].exists)
        XCTAssertFalse(app.buttons["Add to Veil"].exists)
        if importedFiles {
          XCTAssertTrue(app.buttons["Veil landscape.png"].waitForExistence(timeout: 15), app.debugDescription)
          XCTAssertTrue(app.buttons["Veil clip.mp4"].exists)
          capture("Uploaded files")
        } else {
          XCTAssertTrue(app.buttons["Add photos, videos or files"].waitForExistence(timeout: 8))
        }
      } else {
        if importedFiles { tourUploadedLibrary() }
        else { XCTAssertTrue(app.buttons["Add photos, videos or files"].waitForExistence(timeout: 10)) }
        if ProcessInfo.processInfo.environment["VEIL_SHOW_LIBRARY"] == "1" { return }
      }
      app.buttons["Settings"].tap()
      if entry == "Sign in" { testPinEnrollmentAndReplacement() }
      signOutFromSettings()
      XCTAssertTrue(app.buttons["Create an account"].waitForExistence(timeout: 10))
    }
  }

  private func tourUploadedLibrary() {
    XCTAssertTrue(app.buttons["Veil landscape.png"].waitForExistence(timeout: 10))
    XCTAssertTrue(app.buttons["Veil clip.mp4"].exists)
    app.buttons["Veil landscape.png"].tap()
    XCTAssertTrue(app.staticTexts["Veil landscape.png"].exists)
    capture("Photo viewer")
    let center=app.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.5))
    center.tap()
    XCTAssertTrue(app.buttons["Close viewer"].waitForNonExistence(timeout:3))
    center.tap()
    XCTAssertTrue(app.buttons["Close viewer"].waitForExistence(timeout:3))
    app.buttons["Share"].tap()
    let shareSheet=app.otherElements["ActivityListView"].firstMatch
    XCTAssertTrue(shareSheet.waitForExistence(timeout:8),app.debugDescription)
    capture("System sharing")
    app.coordinate(withNormalizedOffset:CGVector(dx:0.5,dy:0.22)).tap()
    XCTAssertTrue(shareSheet.waitForNonExistence(timeout:5))
    app.buttons["More options"].tap()
    app.buttons["About"].tap()
    XCTAssertTrue(app.staticTexts["Date added"].exists)
    capture("About photo")
    app.buttons["Done"].tap()
    app.buttons["Trash"].tap()
    app.buttons["Cancel"].tap()
    XCTAssertTrue(app.buttons["Share"].exists)
    app.buttons["Close viewer"].tap()
    app.buttons["Veil clip.mp4"].tap()
    XCTAssertTrue(app.staticTexts["Veil clip.mp4"].exists)
    capture("Video viewer")
    app.buttons["Close viewer"].tap()
    app.buttons["Photos"].tap()
    XCTAssertTrue(app.buttons["Veil landscape.png"].exists)
    XCTAssertFalse(app.buttons["Veil clip.mp4"].exists)
    app.buttons["All"].tap()
    app.buttons["Gallery options"].tap()
    app.buttons["Medium"].tap()
    app.buttons["Large"].tap()
    app.buttons["Done"].tap()
    app.buttons["Folders"].tap()
    XCTAssertTrue(app.staticTexts["No folders yet"].exists)
    app.buttons["Home"].tap()
    app.buttons["Veil landscape.png"].tap()
    app.buttons["Move to folder"].tap()
    app.buttons["New folder"].tap()
    app.textFields["Folder name"].tap()
    let folderField=app.textFields["Folder name"]
    for character in "Trips" { folderField.typeText(String(character)) }
    XCTAssertEqual(folderField.value as? String,"Trips")
    app.buttons["Create folder"].tap()
    XCTAssertTrue(app.buttons["Folders"].waitForExistence(timeout: 10))
    app.buttons["Folders"].tap()
    app.buttons["Trips"].tap()
    app.buttons["Veil landscape.png"].tap()
    app.buttons["Move to folder"].tap()
    app.buttons["Move to Home"].tap()
    app.buttons["Home"].tap()
    app.buttons["Veil landscape.png"].tap()
    app.buttons["Trash"].tap()
    app.buttons["Move to trash"].tap()
    XCTAssertTrue(app.buttons["Settings"].waitForExistence(timeout: 8))
    app.buttons["Settings"].tap()
    capture("Settings overview")
    app.buttons["Recently deleted"].tap()
    app.buttons["Restore"].tap()
    XCTAssertTrue(app.staticTexts["No recently deleted files."].waitForExistence(timeout: 8))
    app.buttons["Back"].tap()
    let appearance=app.buttons["Appearance"]
    if !appearance.isHittable { app.swipeUp() }
    appearance.tap()
    app.buttons["Dark"].tap()
    app.buttons["rose"].tap()
    capture("Appearance settings")
    app.buttons["Light"].tap()
    app.buttons["teal"].tap()
    app.buttons["Done"].tap()
    app.buttons["Home"].tap()
    XCTAssertTrue(app.buttons["Veil landscape.png"].waitForExistence(timeout: 8))
    capture("Uploaded files after returning login")
  }

  func testSettingsPagesAndAppearancePersistence() throws {
    try XCTSkipUnless(ProcessInfo.processInfo.environment["VEIL_SETTINGS_WALK"]=="1", "Requires a signed-in test account on the dedicated simulator.")
    app.launch()
    XCTAssertTrue(app.buttons["Settings"].waitForExistence(timeout:10))
    app.buttons["Settings"].tap()
    try XCTSkipUnless(app.staticTexts.matching(NSPredicate(format:"label BEGINSWITH 'mira+' AND label ENDSWITH '@veil.test'")).firstMatch.exists)
    func open(_ label:String) {
      let target=app.buttons[label]
      for _ in 0..<5 where !target.isHittable { app.swipeUp() }
      target.tap()
    }
    for (label, content) in [("Signed-in devices","This device"),("Plan & storage","Used storage"),("On-device storage","The picker temporarily copies"),("Privacy","Your files are stored"),("Terms of service","You keep ownership")] {
      open(label)
      XCTAssertTrue(app.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH %@",content)).firstMatch.waitForExistence(timeout:5))
      app.buttons["Back"].tap()
    }
    open("Help")
    for topic in ["Where copies remain","Supported files"] {
      app.buttons[topic].tap()
      XCTAssertTrue(app.staticTexts[topic].exists)
      app.buttons["Back"].tap()
    }
    app.buttons["Back"].tap()
    open("Sign out")
    app.buttons["Cancel"].tap()
    app.buttons["Home"].tap()
    app.buttons["Settings"].tap()
    open("Appearance")
    app.buttons["Dark"].tap()
    app.buttons["rose"].tap()
    app.buttons["Done"].tap()
    app.terminate()
    app.launch()
    XCTAssertTrue(app.buttons["Settings"].waitForExistence(timeout:10))
    app.buttons["Settings"].tap()
    open("Appearance")
    XCTAssertTrue(app.buttons["Dark"].isSelected)
    XCTAssertTrue(app.buttons["rose"].isSelected)
    app.buttons["System"].tap()
    app.buttons["teal"].tap()
    app.buttons["Done"].tap()
    app.buttons["Home"].tap()
    app.buttons["Settings"].tap()
    capture("Settings overview")
  }

  func testSignedInLibraryInteractions() throws {
    try XCTSkipUnless(ProcessInfo.processInfo.environment["VEIL_LIBRARY_TOUR"]=="1", "Requires a populated local test account on the dedicated simulator.")
    app.launch()
    XCTAssertTrue(app.buttons["Settings"].waitForExistence(timeout:10))
    app.buttons["Settings"].tap()
    try XCTSkipUnless(app.staticTexts.matching(NSPredicate(format:"label BEGINSWITH 'mira+' AND label ENDSWITH '@veil.test'")).firstMatch.exists)
    app.buttons["Home"].tap()
    tourUploadedLibrary()
  }

  func testLiveUploadProgressAndCancellation() async throws {
    let linkAvailable = await shapedUploadLinkAvailable()
    try XCTSkipUnless(linkAvailable, "Requires the bandwidth-limited local upload link.")
    app.launch()
    XCTAssertTrue(app.buttons["Home"].waitForExistence(timeout:10))
          app.buttons["Add"].tap()
    let filesButton = app.buttons["Files"]
    XCTAssertTrue(filesButton.waitForExistence(timeout: 8))
    let filesReady = expectation(for: NSPredicate(format: "isEnabled == true"), evaluatedWith: filesButton)
    await fulfillment(of: [filesReady], timeout: 10)
    filesButton.tap()
          let sample = app.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH 'Transfer sample'")).firstMatch
          if !sample.waitForExistence(timeout:2) {
            let folder=app.descendants(matching:.any).matching(NSPredicate(format:"label BEGINSWITH 'Veil samples'")).firstMatch
            XCTAssertTrue(folder.waitForExistence(timeout:6))
            folder.tap()
          }
          guard sample.waitForExistence(timeout:8) else {
            throw XCTSkip("Add the documented 18 MiB Transfer sample.bin to On My iPhone → Veil samples.")
          }
          sample.tap()
          app.buttons["Open"].tap()
          let failed=app.buttons["View transfers, Upload interrupted"]
          if failed.waitForExistence(timeout:4) {
            failed.tap()
            XCTAssertTrue(app.buttons["Retry"].waitForExistence(timeout:5))
            capture("Interrupted upload")
            app.buttons["Retry"].tap()
          }
          let meter = app.buttons["View transfers, Uploading"]
          XCTAssertTrue(meter.waitForExistence(timeout:8))
          capture("Upload starts directly from Files")
          capture("Uploading on Home")
          meter.tap()
          XCTAssertTrue(app.buttons["Cancel upload"].waitForExistence(timeout:5))
          capture("Uploading bytes in Transfers")
          app.buttons["Cancel upload"].tap()
          XCTAssertTrue(app.buttons["Done"].waitForExistence(timeout:8))
          app.buttons["Done"].tap()
          XCTAssertFalse(app.buttons["Transfer sample.bin"].exists)
  }

  func testProtectedPairSurvivesRelaunchAndPickerCancellation() {
    app.launchArguments = ["-VeilRecovery"]
    app.launch()
    XCTAssertTrue(app.buttons["Stage test pair"].waitForExistence(timeout: 120))
    app.buttons["Stage test pair"].tap()
    let report = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Local pair verified")).firstMatch
    XCTAssertTrue(report.waitForExistence(timeout: 10))
    let staged = report.label
    app.terminate()
    app.launch()
    app.buttons["Verify staged originals"].tap()
    XCTAssertTrue(report.waitForExistence(timeout: 10))
    XCTAssertEqual(report.label, staged)
    capture("Recovery – reopened and verified")
    app.buttons["Select test pair from Photos"].tap()
    let cancel = app.buttons["Cancel"].firstMatch
    XCTAssertTrue(cancel.waitForExistence(timeout: 10))
    cancel.tap()
    XCTAssertTrue(app.staticTexts["Selection cancelled."].waitForExistence(timeout: 10))
    app.buttons["Verify staged originals"].tap()
    XCTAssertTrue(report.waitForExistence(timeout: 10))
  }
}
