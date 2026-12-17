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
    app.buttons["Page 2 of 3, Keep the full original"].tap()
    XCTAssertTrue(app.staticTexts["Keep the full original"].exists)
    capture("Welcome – verification")
    app.buttons["Page 3 of 3, Decide what stays"].tap()
    XCTAssertTrue(app.staticTexts["Decide what stays"].exists)
    capture("Welcome – consent")
    app.buttons["Create an account"].tap()
    XCTAssertTrue(app.staticTexts["Create your account."].exists)
    app.buttons["Continue with email"].tap()
    XCTAssertTrue(app.staticTexts["Enter a valid email address."].exists)
    capture("Create account – validation")
    app.buttons["Back"].tap()
    app.buttons["Sign in"].tap()
    XCTAssertTrue(app.staticTexts["Sign in to continue"].exists)
    app.buttons["Continue with Apple"].tap()
    XCTAssertTrue(app.staticTexts["Sign-in is unavailable in this build."].exists)
    capture("Sign in – unavailable")
    app.buttons["Back"].tap()
    XCTAssertTrue(app.buttons["Create an account"].exists)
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
