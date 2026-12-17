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
    XCTAssertTrue(app.staticTexts["Apple and Google sign-in are unavailable."].exists)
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
  func testLocalEmailSignupAndReturningLogin() async throws {
    try XCTSkipUnless(ProcessInfo.processInfo.environment["VEIL_LOCAL_AUTH"] == "1", "Requires the loopback test inbox and auth service.")
    let email = "uitest-" + UUID().uuidString.lowercased() + "@veil.test"
    var previousID: String?
    for entry in ["Create an account", "Sign in"] {
      app.launch()
      XCTAssertTrue(app.buttons[entry].waitForExistence(timeout: 20))
      app.buttons[entry].tap()
      let field = app.textFields["Email address"]
      field.tap()
      field.typeText(email + "\n")
      XCTAssertTrue(app.staticTexts["Check your email."].waitForExistence(timeout: 10))
      capture("Email verification")
      let (code, id) = try await readCode(for: email, excluding: previousID)
      previousID = id
      let codeField = app.textFields["Sign-in code"]
      codeField.tap()
      codeField.typeText(code)
      app.buttons["Continue"].tap()
      XCTAssertTrue(app.staticTexts["Your account"].waitForExistence(timeout: 10))
      XCTAssertTrue(app.staticTexts[email].exists)
      if entry == "Create an account" {
        app.terminate()
        app.launch()
        XCTAssertTrue(app.staticTexts[email].waitForExistence(timeout: 12))
      }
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
