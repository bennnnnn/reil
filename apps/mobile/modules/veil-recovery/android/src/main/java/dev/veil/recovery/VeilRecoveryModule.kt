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
    AsyncFunction("storePendingCapture") { source: String, owner: String, name: String ->
      val directory = pendingDirectory(owner)
      val safeName = File(name).name.also { require(it.isNotBlank() && it != "." && it != "..") }
      val id = UUID.randomUUID().toString()
      val temporary = File(directory, ".$id.tmp")
      val destination = File(directory, "${id}__$safeName")
      val input = if (source.startsWith("content://")) {
        requireNotNull(context.contentResolver.openInputStream(android.net.Uri.parse(source)))
      } else {
        val sourceFile = File(URI(source))
        require(sourceFile.isFile)
        sourceFile.inputStream()
      }
      input.use { inputStream -> temporary.outputStream().use { inputStream.copyTo(it) } }
      check(temporary.renameTo(destination))
      pendingRecord(destination)
    }
    AsyncFunction("listPendingCaptures") { owner: String ->
      val directory = pendingDirectory(owner)
      directory.listFiles().orEmpty().filter {
        it.isFile && it.name.contains("__") &&
          !File(directory, ".${it.name.substringBefore("__")}.uploaded").exists()
      }.sortedBy { it.name }.map { pendingRecord(it) }
    }
    AsyncFunction("deletePendingCapture") { owner: String, uri: String ->
      val directory = pendingDirectory(owner).canonicalFile
      val target = File(URI(uri)).canonicalFile
      require(target.parentFile == directory && target.name.contains("__"))
      if (target.exists()) check(target.delete())
    }
    AsyncFunction("markPendingCaptureUploaded") { owner: String, uri: String, recordId: String ->
      val directory = pendingDirectory(owner).canonicalFile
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

  private fun pendingRecord(file: File) = mapOf(
    "uri" to android.net.Uri.fromFile(file).toString(),
    "name" to file.name.substringAfter("__"),
    "size" to file.length(),
    "lastModified" to file.lastModified()
  )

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
