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
