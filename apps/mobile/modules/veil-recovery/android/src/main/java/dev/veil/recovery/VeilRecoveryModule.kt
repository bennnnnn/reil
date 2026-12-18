package dev.veil.recovery

import android.content.Context
import android.content.pm.ApplicationInfo
import com.google.crypto.tink.BinaryKeysetReader
import com.google.crypto.tink.BinaryKeysetWriter
import com.google.crypto.tink.KeysetHandle
import com.google.crypto.tink.KeyTemplates
import com.google.crypto.tink.StreamingAead
import com.google.crypto.tink.integration.android.AndroidKeystoreKmsClient
import com.google.crypto.tink.streamingaead.StreamingAeadConfig
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.net.URI
import java.security.MessageDigest
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

private data class Fixture(val name: String, val bytes: Long, val sha256: String, val id: String)

private val fixtures = listOf(
  Fixture("sample.png", 75705, "5acc3a923adceca076163b1b45236cdaff9ed711041a8d8537cc693d1aa5c48f", "01"),
  Fixture("sample.mp4", 32325, "032b835b7953e623fe131b277abff2620efd657da0556792bd39d056bd18c1d7", "02")
)

class VeilRecoveryModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)
  private fun enabled() = context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

  override fun definition() = ModuleDefinition {
    Name("VeilRecovery")
    Constant("available") { enabled() }
    Constant("openAtLaunch") { false }
    AsyncFunction("stage") {
      check(enabled())
      stage(context)
    }
    AsyncFunction("verify") {
      check(enabled())
      verify(File(context.noBackupFilesDir, "veil-fixture-pair"))
    }
    AsyncFunction("storePendingCapture") { source: String, owner: String, name: String, folderId: String? ->
      val directory = pendingDirectory(owner)
      val safeName = File(name).name.also { require(it.isNotBlank() && it != "." && it != "..") }
      val id = UUID.randomUUID().toString()
      val temporary = File(directory, ".$id.tmp")
      val destination = File(directory, "${id}__$safeName")
      val sourceFile = File(URI(source))
      require(sourceFile.isFile)
      val item = JSONObject().put("source", source).put("destination", android.net.Uri.fromFile(destination).toString())
        .put("name", safeName).put("size", sourceFile.length()).put("lastModified", sourceFile.lastModified())
        .put("folderId", folderId ?: JSONObject.NULL)
      val manifest = readPending(directory)
      for (i in manifest.length() - 1 downTo 0) if (manifest.getJSONObject(i).optString("source") == source) manifest.remove(i)
      manifest.put(item)
      writePending(directory, manifest)
      try {
        sourceFile.inputStream().use { input -> temporary.outputStream().use { input.copyTo(it) } }
        check(temporary.renameTo(destination))
      } catch (_: Exception) {
        if (temporary.exists()) check(temporary.delete())
        return@AsyncFunction mapOf("uri" to source, "name" to safeName, "size" to sourceFile.length(),
          "lastModified" to sourceFile.lastModified(), "folderId" to folderId, "unstaged" to true)
      }
      pendingRecord(destination, folderId)
    }
    AsyncFunction("listPendingCaptures") { owner: String ->
      val directory = pendingDirectory(owner)
      removeAbandonedTemporaries(directory)
      val manifest = readPending(directory)
      val staged = directory.listFiles().orEmpty().filter {
        val uri = android.net.Uri.fromFile(it).toString()
        val completed = (0 until manifest.length()).any { index ->
          val row = manifest.getJSONObject(index)
          row.optString("destination") == uri && row.has("recordId")
        }
        it.isFile && it.name.contains("__") && !completed &&
          !File(directory, ".${it.name.substringBefore("__")}.uploaded").exists()
      }.sortedBy { it.name }
      val stagedRows = staged.map { file ->
        val uri = android.net.Uri.fromFile(file).toString()
        val row = (0 until manifest.length()).asSequence().map { manifest.getJSONObject(it) }
          .firstOrNull { it.optString("destination") == uri && !it.has("recordId") }
        pendingRecord(file, row?.optString("folderId")?.takeUnless { it.isBlank() || it == "null" })
      }
      val stagedUris = staged.map { android.net.Uri.fromFile(it).toString() }.toSet()
      val unstaged = (0 until manifest.length()).mapNotNull { i ->
        val row = manifest.getJSONObject(i)
        if (row.has("recordId")) return@mapNotNull null
        val target = File(URI(row.getString("destination")))
        if (target.isFile) {
          if (row.getString("destination") in stagedUris) null
          else pendingRecord(target, row.optString("folderId").takeUnless { it.isBlank() || it == "null" })
        } else mapOf("uri" to row.getString("source"), "name" to row.getString("name"),
          "size" to row.getLong("size"), "lastModified" to row.getLong("lastModified"),
          "folderId" to row.optString("folderId").takeUnless { it.isBlank() || it == "null" }, "unstaged" to true)
      }
      stagedRows + unstaged
    }
    AsyncFunction("deletePendingCapture") { owner: String, uri: String ->
      val directory = pendingDirectory(owner).canonicalFile
      val manifest = readPending(directory)
      for (i in 0 until manifest.length()) {
        val row = manifest.getJSONObject(i)
        if (row.optString("source") == uri) {
          val source = File(URI(uri)).canonicalFile
          val cache = File(context.cacheDir, "ImagePicker").canonicalFile
          require(source.path.startsWith(cache.path + File.separator))
          if (source.exists()) check(source.delete())
          manifest.remove(i)
          writePending(directory, manifest)
          return@AsyncFunction
        }
        if (row.optString("destination") == uri) {
          val target = File(URI(uri)).canonicalFile
          require(target.parentFile == directory && target.name.contains("__"))
          if (target.exists()) check(target.delete())
          manifest.remove(i)
          writePending(directory, manifest)
          return@AsyncFunction
        }
      }
      val imagePickerCache = File(context.cacheDir, "ImagePicker").canonicalFile
      val cacheSource = File(URI(uri)).canonicalFile
      if (cacheSource.path.startsWith(imagePickerCache.path + File.separator)) {
        if (cacheSource.exists()) check(cacheSource.delete())
        return@AsyncFunction
      }
      val target = File(URI(uri)).canonicalFile
      require(target.parentFile == directory && target.name.contains("__"))
      if (target.exists()) check(target.delete())
    }
    AsyncFunction("markPendingCaptureUploaded") { owner: String, uri: String, recordId: String ->
      val directory = pendingDirectory(owner).canonicalFile
      val manifest = readPending(directory)
      for (i in 0 until manifest.length()) {
        val row = manifest.getJSONObject(i)
        if (row.optString("source") == uri || row.optString("destination") == uri) {
          row.put("recordId", recordId)
          writePending(directory, manifest)
          return@AsyncFunction
        }
      }
      val target = File(URI(uri)).canonicalFile
      require(target.parentFile == directory && target.isFile && recordId.isNotBlank())
      val id = target.name.substringBefore("__")
      UUID.fromString(id)
      val temporary = File(directory, ".$id.uploaded.tmp")
      val receipt = File(directory, ".$id.uploaded")
      temporary.writeText(recordId)
      check(temporary.renameTo(receipt))
    }
  }

  private fun pendingDirectory(owner: String): File {
    val id = UUID.fromString(owner).toString()
    return File(context.noBackupFilesDir, "veil-pending/$id").also { check(it.isDirectory || it.mkdirs()) }
  }

  private fun readPending(directory: File): JSONArray {
    val file = File(directory, ".manifest.json")
    val previous = File(directory, ".manifest.previous")
    return when {
      file.isFile -> JSONArray(file.readText())
      previous.isFile -> JSONArray(previous.readText())
      else -> JSONArray()
    }
  }

  private fun writePending(directory: File, value: JSONArray) {
    val temporary = File(directory, ".manifest.tmp")
    val destination = File(directory, ".manifest.json")
    val previous = File(directory, ".manifest.previous")
    temporary.writeText(value.toString())
    if (previous.exists()) check(previous.delete())
    if (destination.exists()) check(destination.renameTo(previous))
    if (!temporary.renameTo(destination)) {
      if (previous.exists()) previous.renameTo(destination)
      error("Could not update pending capture records.")
    }
    previous.delete()
  }

  private fun pendingRecord(file: File, folderId: String? = null): Map<String, Any?> = mapOf(
    "uri" to android.net.Uri.fromFile(file).toString(), "name" to file.name.substringAfter("__"),
    "size" to file.length(), "lastModified" to file.lastModified(), "folderId" to folderId, "unstaged" to false
  )

  private fun removeAbandonedTemporaries(directory: File) {
    val cutoff = System.currentTimeMillis() - 5 * 60 * 1000
    directory.listFiles().orEmpty().filter {
      it.isFile && it.name.matches(Regex("\\.[0-9a-fA-F-]{36}\\.tmp")) && it.lastModified() < cutoff
    }.forEach { it.delete() }
  }

  // The separators and ASCII fields are fixed for this local synthetic profile.
  private fun binding(version: UUID, item: Fixture) =
    "veil-fixture-v1|00|${item.id}|$version|${item.id}|original".toByteArray(Charsets.UTF_8)

  private fun master() = AndroidKeystoreKmsClient.getOrGenerateNewAeadKey("android-keystore://veil-fixture-wrap-v1")

  @Synchronized private fun stage(context: Context): String {
    val destination = File(context.noBackupFilesDir, "veil-fixture-pair")
    if (destination.exists()) return verify(destination)
    StreamingAeadConfig.register()
    val version = UUID.randomUUID()
    val pending = File(context.noBackupFilesDir, "veil-pending-$version")
    check(pending.mkdir())
    try {
      val wrapper = master()
      for (item in fixtures) {
        val aad = binding(version, item)
        val handle = KeysetHandle.generateNew(KeyTemplates.get("AES128_GCM_HKDF_1MB"))
        handle.writeWithAssociatedData(BinaryKeysetWriter.withFile(File(pending, item.id + ".key")), wrapper, aad)
        val cipher = handle.getPrimitive(StreamingAead::class.java)
        context.assets.open(item.name).use { input ->
          cipher.newEncryptingStream(File(pending, item.id).outputStream(), aad).use { input.copyTo(it) }
        }
      }
      File(pending, "version").writeText(version.toString())
      verify(pending)
      check(pending.renameTo(destination))
      return verify(destination)
    } finally { pending.deleteRecursively() }
  }

  private fun verify(directory: File): String {
    StreamingAeadConfig.register()
    val version = UUID.fromString(File(directory, "version").readText())
    val wrapper = master()
    val rows = fixtures.map { item ->
      val aad = binding(version, item)
      val handle = KeysetHandle.readWithAssociatedData(BinaryKeysetReader.withFile(File(directory, item.id + ".key")), wrapper, aad)
      val cipher = handle.getPrimitive(StreamingAead::class.java)
      val digest = MessageDigest.getInstance("SHA-256")
      var total = 0L
      cipher.newDecryptingStream(File(directory, item.id).inputStream(), aad).use { input ->
        val buffer = ByteArray(8192)
        while (true) {
          val read = input.read(buffer)
          if (read < 0) break
          digest.update(buffer, 0, read)
          total += read
        }
      }
      val hash = digest.digest().joinToString("") { "%02x".format(it) }
      check(total == item.bytes && hash == item.sha256)
      "${item.name} · $total bytes\n$hash"
    }
    return (listOf("Local pair verified") + rows).joinToString("\n\n")
  }
}
