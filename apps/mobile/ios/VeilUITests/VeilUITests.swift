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

  @MainActor
  private func chooseSampleFiles() {
    func item(_ prefix: String) -> XCUIElement {
      app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", prefix)).firstMatch
    }
    let folder = item("Veil samples")
    let photo = item("Veil landscape")
    if !photo.waitForExistence(timeout: 2) {
      if !folder.exists {
        let browse = app.buttons.matching(NSPredicate(format: "label ==[c] 'Browse'")).firstMatch
        if browse.exists { browse.tap() }
        if !folder.waitForExistence(timeout: 1) {
          let device = item("On My iPhone")
          if device.exists { device.tap() }
        }
      }
      XCTAssertTrue(folder.waitForExistence(timeout: 5), app.debugDescription)
      folder.tap()
    }
    XCTAssertTrue(photo.waitForExistence(timeout: 5), app.debugDescription)
    photo.tap()
    item("Veil clip").tap()
    capture("System Files selection")
    let open = app.buttons["Open"]
    XCTAssertTrue(open.waitForExistence(timeout: 5), app.debugDescription)
    open.tap()
  }

  @MainActor
  func testLocalEmailSignupAndReturningLogin() async throws {
    try XCTSkipUnless(ProcessInfo.processInfo.environment["VEIL_LOCAL_AUTH"] == "1", "Requires the loopback test inbox and auth service.")
    let email = "mira+" + UUID().uuidString.prefix(8).lowercased() + "@veil.test"
    var previousID: String?
    for entry in ["Create an account", "Sign in"] {
      app.launch()
      if entry == "Create an account", app.buttons["Settings"].waitForExistence(timeout: 3) {
        app.buttons["Settings"].tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format:"label BEGINSWITH 'mira+' AND label ENDSWITH '@veil.test'")).firstMatch.exists, "Use the dedicated test simulator with a signed-out account.")
        app.buttons["Sign out"].tap()
      }
      XCTAssertTrue(app.buttons[entry].waitForExistence(timeout: 20))
      app.buttons[entry].tap()
      let field = app.textFields["Email address"]
      field.tap()
      field.typeText(email)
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
        app.buttons["Files"].tap()
        chooseSampleFiles()
        XCTAssertTrue(app.buttons["Upload 2 files"].waitForExistence(timeout: 8), app.debugDescription)
        capture("Selected local originals")
        app.buttons["Upload 2 files"].tap()
        XCTAssertTrue(app.staticTexts["2 files uploaded to this Mac."].waitForExistence(timeout: 15), app.debugDescription)
        capture("Uploaded files")
      } else {
        XCTAssertTrue(app.buttons["Veil landscape.png"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.buttons["Veil clip.mp4"].exists)
        app.buttons["Veil landscape.png"].tap()
        XCTAssertTrue(app.staticTexts["Veil landscape.png"].exists)
        app.buttons["Back"].tap()
        app.buttons["Veil clip.mp4"].tap()
        XCTAssertTrue(app.staticTexts["Veil clip.mp4"].exists)
        app.buttons["Back"].tap()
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
        capture("Uploaded files after returning login")
        if ProcessInfo.processInfo.environment["VEIL_SHOW_LIBRARY"] == "1" { return }
      }
      app.buttons["Settings"].tap()
      app.buttons["Sign out"].tap()
      XCTAssertTrue(app.buttons["Create an account"].waitForExistence(timeout: 10))
    }
  }

  func testProtectedPairSurvivesRelaunchAndPickerCancellation() {
    app.launchArguments = ["-VeilRecovery"]
    app.launch()
    XCTAssertTrue(app.buttons["Stage test pair"].waitForExistence(timeout: 25))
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
