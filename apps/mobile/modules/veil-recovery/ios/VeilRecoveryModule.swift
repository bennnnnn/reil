import CryptoKit
import ExpoModulesCore
import PhotosUI
import UniformTypeIdentifiers

// The feasibility entry point has no API for deleting an original or accepting an arbitrary path.
public final class VeilRecoveryModule: Module {
  public func definition() -> ModuleDefinition {
    Name("VeilRecovery")
#if DEBUG || targetEnvironment(simulator)
    Constant("available") { true }
    Constant("openAtLaunch") { ProcessInfo.processInfo.arguments.contains("-VeilRecovery") }
    AsyncFunction("shareLocalFile") { (id: String, name: String, cookie: String, promise: Promise) in
      guard UUID(uuidString:id) != nil, let controller = self.appContext?.utilities?.currentViewController(),
            let url = URL(string:"http://127.0.0.1:4381/api/local/files/" + id) else {
        promise.reject("SHARE_UNAVAILABLE","Sharing is unavailable.")
        return
      }
      let config = URLSessionConfiguration.ephemeral
      config.httpShouldSetCookies = false
      config.urlCache = nil
      let session = URLSession(configuration:config)
      var request = URLRequest(url:url)
      request.setValue(cookie, forHTTPHeaderField:"Cookie")
      session.dataTask(with:request) { data, response, error in
        session.finishTasksAndInvalidate()
        DispatchQueue.main.async {
          guard let data, error == nil, (response as? HTTPURLResponse)?.statusCode == 200,
                controller.viewIfLoaded?.window != nil, controller.presentedViewController == nil else {
            promise.reject("SHARE_UNAVAILABLE","Couldn’t open sharing.")
            return
          }
          let item = NSItemProvider()
          item.suggestedName = name
          let type = UTType(filenameExtension:(name as NSString).pathExtension) ?? .data
          item.registerDataRepresentation(forTypeIdentifier:type.identifier, visibility:.all) { completion in
            completion(data,nil)
            return nil
          }
          let config = UIActivityItemsConfiguration(itemProviders:[item])
          let sheet = UIActivityViewController(activityItemsConfiguration:config)
          sheet.popoverPresentationController?.sourceView = controller.view
          sheet.popoverPresentationController?.sourceRect = controller.view.bounds
          sheet.completionWithItemsHandler = { _,_,_,error in
            if error != nil { promise.reject("SHARE_FAILED","Couldn’t share the file.") }
            else { promise.resolve(nil) }
          }
          controller.present(sheet,animated:true)
        }
      }.resume()
    }.runOnQueue(.main)
    AsyncFunction("stage") { () -> String in
      let files = try FixturePair.names.map { name in
        guard let url = Bundle.main.url(forResource: name, withExtension: nil, subdirectory: "Fixtures.bundle") else {
          throw FixtureError.unavailable
        }
        return try FixturePair.readFixture(at: url)
      }
      return try FixturePair.stage(files)
    }
    AsyncFunction("verify") { () -> String in try FixturePair.verify() }
    AsyncFunction("pick") { (promise: Promise) in
      guard self.pickerDelegate == nil, let controller = self.appContext?.utilities?.currentViewController() else {
        promise.reject("PICKER_BUSY", "The picker is unavailable.")
        return
      }
      var configuration = PHPickerConfiguration()
      configuration.filter = .any(of: [.images, .videos])
      configuration.selectionLimit = 2
      configuration.preferredAssetRepresentationMode = .current
      let picker = PHPickerViewController(configuration: configuration)
      let delegate = FixturePicker { result in
        self.pickerDelegate = nil
        switch result {
        case .success(let report): promise.resolve(report)
        case .failure: promise.reject("FIXTURE_PAIR", "Choose the two supplied original fixtures.")
        }
      }
      self.pickerDelegate = delegate
      picker.delegate = delegate
      controller.present(picker, animated: true)
    }.runOnQueue(.main)
#else
    Constant("available") { false }
    Constant("openAtLaunch") { false }
#endif
  }
#if DEBUG || targetEnvironment(simulator)
  private var pickerDelegate: FixturePicker?
#endif
}

#if DEBUG || targetEnvironment(simulator)
private enum FixtureError: Error { case unavailable, invalidPair }

private enum FixturePair {
  static let names = ["sample.png", "sample.mp4"]
  static let hashes = [
    "5acc3a923adceca076163b1b45236cdaff9ed711041a8d8537cc693d1aa5c48f",
    "032b835b7953e623fe131b277abff2620efd657da0556792bd39d056bd18c1d7"
  ]
  static let manager = FileManager.default
  static func digest(_ data: Data) -> String {
    SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
  }
  static func directory() throws -> URL {
    try manager.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent("VeilFixturePair", isDirectory: true)
  }
  static func readFixture(at url: URL) throws -> Data {
    let file = try FileHandle(forReadingFrom: url)
    defer { try? file.close() }
    guard let data = try file.read(upToCount: 128 * 1024), hashes.contains(digest(data)),
          try file.read(upToCount: 1)?.isEmpty != false else { throw FixtureError.invalidPair }
    return data
  }
  static func stage(_ files: [Data]) throws -> String {
    guard files.count == 2, Set(files.map(digest)) == Set(hashes) else { throw FixtureError.invalidPair }
    let destination = try directory()
    if manager.fileExists(atPath: destination.path) { return try verify() }
    var temp = destination.deletingLastPathComponent().appendingPathComponent(UUID().uuidString, isDirectory: true)
    try manager.createDirectory(at: temp, withIntermediateDirectories: false,
                                attributes: [.protectionKey: FileProtectionType.complete])
    defer { try? manager.removeItem(at: temp) }
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try temp.setResourceValues(values)
    for (name, hash) in zip(names, hashes) {
      guard let data = files.first(where: { digest($0) == hash }) else { throw FixtureError.invalidPair }
      try data.write(to: temp.appendingPathComponent(name), options: [.completeFileProtection, .atomic])
    }
    do { try manager.moveItem(at: temp, to: destination) }
    catch { if !manager.fileExists(atPath: destination.path) { throw error } }
    return try verify()
  }
  static func verify() throws -> String {
    let dir = try directory()
    guard try dir.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true else {
      throw FixtureError.unavailable
    }
    let rows = try zip(names, hashes).map { name, hash in
      let url = dir.appendingPathComponent(name)
      let data = try readFixture(at: url)
      let attributes = try manager.attributesOfItem(atPath: url.path)
      guard digest(data) == hash else { throw FixtureError.invalidPair }
#if !targetEnvironment(simulator)
      guard attributes[.protectionKey] as? FileProtectionType == .complete else {
        throw FixtureError.invalidPair
      }
#else
      _ = attributes // File protection classes depend on physical iOS hardware.
#endif
      return "\(name) · \(data.count) bytes\n\(hash)"
    }
    return (["Local pair verified"] + rows).joined(separator: "\n\n")
  }
}

private final class FixturePicker: NSObject, PHPickerViewControllerDelegate {
  let completion: (Result<String, Error>) -> Void
  init(completion: @escaping (Result<String, Error>) -> Void) { self.completion = completion }

  func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
    picker.dismiss(animated: true)
    if results.isEmpty { completion(.success("Selection cancelled.")); return }
    guard results.count == 2 else { completion(.failure(FixtureError.invalidPair)); return }
    Task {
      do {
        var pair: [Data] = []
        for result in results {
          let provider = result.itemProvider
          let type = provider.registeredTypeIdentifiers.first { id in
            guard let type = UTType(id) else { return false }
            return type.conforms(to: .image) || type.conforms(to: .movie)
          }
          guard let type else { throw FixtureError.invalidPair }
          let data: Data = try await withCheckedThrowingContinuation { continuation in
            provider.loadFileRepresentation(forTypeIdentifier: type) { url, _ in
              guard let url else { continuation.resume(throwing: FixtureError.unavailable); return }
              continuation.resume(with: Result { try FixturePair.readFixture(at: url) })
            }
          }
          pair.append(data)
        }
        let report = try FixturePair.stage(pair)
        await MainActor.run { completion(.success(report)) }
      } catch {
        await MainActor.run { completion(.failure(error)) }
      }
    }
  }
}
#endif
