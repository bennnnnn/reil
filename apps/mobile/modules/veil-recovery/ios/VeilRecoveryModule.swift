import CryptoKit
import ExpoModulesCore
import PhotosUI
import UniformTypeIdentifiers

// The feasibility entry point has no API for deleting an original or accepting an arbitrary path.
public final class VeilRecoveryModule: Module {
  public func definition() -> ModuleDefinition {
    Name("VeilRecovery")
    AsyncFunction("storePendingCapture") { (source: String, owner: String, name: String, folderId: String?) throws -> [String: Any] in
      try PendingCapture.store(source: source, owner: owner, name: name, folderId: folderId)
    }
    AsyncFunction("listPendingCaptures") { (owner: String) throws -> [[String: Any]] in
      try PendingCapture.list(owner: owner)
    }
    AsyncFunction("deletePendingCapture") { (owner: String, uri: String) throws in
      try PendingCapture.delete(owner: owner, uri: uri)
    }
    AsyncFunction("markPendingCaptureUploaded") { (owner: String, uri: String, recordID: String) throws in
      try PendingCapture.markUploaded(owner: owner, uri: uri, recordID: recordID)
    }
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

private enum PendingCapture {
  static let manager = FileManager.default
  private struct ManifestItem: Codable {
    var source: String
    var destination: String
    var name: String
    var size: Int64
    var lastModified: Double
    var folderId: String?
    var recordID: String?
  }

  static func directory(owner: String) throws -> URL {
    guard UUID(uuidString: owner) != nil else { throw NSError(domain: "VeilPendingCapture", code: 1) }
    let root = try manager.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent("VeilPendingCaptures", isDirectory: true)
    var destination = root.appendingPathComponent(owner, isDirectory: true)
    try manager.createDirectory(at: destination, withIntermediateDirectories: true,
                               attributes: [.protectionKey: FileProtectionType.complete])
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try destination.setResourceValues(values)
    return destination
  }

  static func safeName(_ input: String) throws -> String {
    let name = URL(fileURLWithPath: input).lastPathComponent
    guard !name.isEmpty, name != ".", name != "..", !name.contains("/") else {
      throw NSError(domain: "VeilPendingCapture", code: 2)
    }
    return name
  }

  static func manifestURL(_ dir: URL) -> URL { dir.appendingPathComponent(".manifest.json") }

  private static func readManifest(_ dir: URL) throws -> [ManifestItem] {
    let url = manifestURL(dir)
    guard manager.fileExists(atPath: url.path) else { return [] }
    return try JSONDecoder().decode([ManifestItem].self, from: Data(contentsOf: url))
  }

  private static func writeManifest(_ items: [ManifestItem], _ dir: URL) throws {
    let url = manifestURL(dir)
    try JSONEncoder().encode(items).write(to: url, options: [.completeFileProtection, .atomic])
    try manager.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: url.path)
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    var protectedURL = url
    try protectedURL.setResourceValues(values)
  }

  static func record(_ url: URL, folderId: String? = nil) throws -> [String: Any] {
    let attributes = try manager.attributesOfItem(atPath: url.path)
    guard let separator = url.lastPathComponent.range(of: "__") else {
      throw NSError(domain: "VeilPendingCapture", code: 3)
    }
    let name = String(url.lastPathComponent[separator.upperBound...])
    var row: [String: Any] = ["uri": url.absoluteString, "name": name,
      "size": attributes[.size] as? Int64 ?? 0,
      "lastModified": ((attributes[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0) * 1000,
      "unstaged": false]
    if let folderId { row["folderId"] = folderId }
    return row
  }

  static func store(source: String, owner: String, name: String, folderId: String?) throws -> [String: Any] {
    guard let sourceURL = URL(string: source), sourceURL.isFileURL else { throw NSError(domain: "VeilPendingCapture", code: 4) }
    let filename = try safeName(name)
    let dir = try directory(owner: owner)
    let id = UUID().uuidString
    let temporary = dir.appendingPathComponent("." + id + ".tmp")
    let destination = dir.appendingPathComponent(id + "__" + filename)
    let sourceAttributes = try manager.attributesOfItem(atPath: sourceURL.path)
    let item = ManifestItem(
      source: sourceURL.absoluteString,
      destination: destination.absoluteString,
      name: filename,
      size: sourceAttributes[.size] as? Int64 ?? 0,
      lastModified: ((sourceAttributes[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0) * 1000,
      folderId: folderId,
      recordID: nil
    )
    var manifest = try readManifest(dir).filter { $0.source != item.source }
    manifest.append(item)
    try writeManifest(manifest, dir)
    do {
      try manager.copyItem(at: sourceURL, to: temporary)
      try manager.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: temporary.path)
      try manager.moveItem(at: temporary, to: destination)
    } catch {
      if manager.fileExists(atPath: temporary.path) { try manager.removeItem(at: temporary) }
      var row: [String: Any] = ["uri": sourceURL.absoluteString, "name": filename, "size": item.size,
        "lastModified": item.lastModified, "unstaged": true]
      if let folderId { row["folderId"] = folderId }
      return row
    }
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    var protectedDestination = destination
    try protectedDestination.setResourceValues(values)
    return try record(destination, folderId: folderId)
  }

  static func list(owner: String) throws -> [[String: Any]] {
    let dir = try directory(owner: owner)
    removeAbandonedTemporaries(dir)
    let manifest = try readManifest(dir)
    let staged = try manager.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)
      .filter { url in
        guard let id = captureID(url), url.lastPathComponent.contains("__") else { return false }
        return !manager.fileExists(atPath: dir.appendingPathComponent("." + id + ".uploaded").path)
          && !manifest.contains(where: { $0.destination == url.absoluteString && $0.recordID != nil })
      }
      .sorted { $0.lastPathComponent < $1.lastPathComponent }
      .map { url -> [String: Any] in
        let folderId = manifest.first(where: { $0.destination == url.absoluteString && $0.recordID == nil })?.folderId
        return try record(url, folderId: folderId)
      }
    let stagedURIs = Set(staged.compactMap { $0["uri"] as? String })
    let unstaged = try manifest.compactMap { item -> [String: Any]? in
      guard item.recordID == nil else { return nil }
      let target = URL(string: item.destination)!
      if manager.fileExists(atPath: target.path) {
        guard !stagedURIs.contains(item.destination) else { return nil }
        return try record(target, folderId: item.folderId)
      }
      var row: [String: Any] = ["uri": item.source, "name": item.name, "size": item.size,
        "lastModified": item.lastModified, "unstaged": true]
      if let folderId = item.folderId { row["folderId"] = folderId }
      return row
    }
    return staged + unstaged
  }

  static func captureID(_ url: URL) -> String? {
    guard let separator = url.lastPathComponent.range(of: "__") else { return nil }
    let id = String(url.lastPathComponent[..<separator.lowerBound])
    return UUID(uuidString: id) == nil ? nil : id
  }

  private static func removeAbandonedTemporaries(_ dir: URL) {
    guard let urls = try? manager.contentsOfDirectory(at: dir, includingPropertiesForKeys: [.contentModificationDateKey]) else { return }
    let cutoff = Date().addingTimeInterval(-5 * 60)
    for url in urls where url.lastPathComponent.range(of: #"^\.[0-9A-Fa-f-]{36}\.tmp$"#, options: .regularExpression) != nil {
      if let date = try? url.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate,
         date < cutoff { try? manager.removeItem(at: url) }
    }
  }

  static func delete(owner: String, uri: String) throws {
    guard let url = URL(string: uri), url.isFileURL else { throw NSError(domain: "VeilPendingCapture", code: 5) }
    let dir = try directory(owner: owner)
    let manifest = try readManifest(dir)
    if let item = manifest.first(where: { $0.source == uri }) {
      let cache = try manager.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: false)
        .appendingPathComponent("ImagePicker", isDirectory: true)
      guard url.standardizedFileURL.path.hasPrefix(cache.standardizedFileURL.path + "/") else {
        throw NSError(domain: "VeilPendingCapture", code: 9)
      }
      if manager.fileExists(atPath: url.path) { try manager.removeItem(at: url) }
      try writeManifest(readManifest(dir).filter { $0.source != item.source }, dir)
      return
    }
    let imagePickerCache = try manager.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: false)
      .appendingPathComponent("ImagePicker", isDirectory: true)
    if url.standardizedFileURL.path.hasPrefix(imagePickerCache.standardizedFileURL.path + "/") {
      if manager.fileExists(atPath: url.path) { try manager.removeItem(at: url) }
      return
    }
    guard url.standardizedFileURL.path.hasPrefix(dir.standardizedFileURL.path + "/") else {
      throw NSError(domain: "VeilPendingCapture", code: 6)
    }
    if manager.fileExists(atPath: url.path) { try manager.removeItem(at: url) }
    if manifest.contains(where: { $0.destination == uri }) {
      try writeManifest(manifest.filter { $0.destination != uri }, dir)
    }
  }

  static func markUploaded(owner: String, uri: String, recordID: String) throws {
    guard let url = URL(string: uri), url.isFileURL, !recordID.isEmpty else { throw NSError(domain: "VeilPendingCapture", code: 7) }
    let dir = try directory(owner: owner)
    if let index = try readManifest(dir).firstIndex(where: { $0.source == uri || $0.destination == uri }) {
      var manifest = try readManifest(dir)
      manifest[index].recordID = recordID
      try writeManifest(manifest, dir)
      return
    }
    guard let id = captureID(url) else { throw NSError(domain: "VeilPendingCapture", code: 7) }
    guard url.standardizedFileURL.path.hasPrefix(dir.standardizedFileURL.path + "/"),
          manager.fileExists(atPath: url.path) else { throw NSError(domain: "VeilPendingCapture", code: 8) }
    let temporary = dir.appendingPathComponent("." + id + ".uploaded.tmp")
    let receipt = dir.appendingPathComponent("." + id + ".uploaded")
    try Data(recordID.utf8).write(to: temporary, options: [.completeFileProtection, .atomic])
    try manager.moveItem(at: temporary, to: receipt)
    try manager.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: receipt.path)
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    var protectedReceipt = receipt
    try protectedReceipt.setResourceValues(values)
  }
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
