from __future__ import annotations

import hashlib
import os
import pathlib
import subprocess
import tempfile
import unittest

import tink
from tink import secret_key_access, streaming_aead

from canonical_aad import canonical_aad


TOOL = pathlib.Path(os.environ.get("VEIL_STREAM_TOOL", "build/veil_stream_tool"))
FIELDS = ("fixture-account", "fixture-file", "fixture-version", "fixture-resource", "original")
AAD = canonical_aad(*FIELDS)
SEGMENT_BYTES = 1024 * 1024


def read_all(stream) -> bytes:
    chunks = []
    while True:
        block = stream.read(64 * 1024)
        if not block:
            return b"".join(chunks)
        chunks.append(block)


class TinkInteroperabilityTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        streaming_aead.register()
        cls.handle = tink.new_keyset_handle(
            streaming_aead.streaming_aead_key_templates.AES128_GCM_HKDF_1MB
        )
        cls.keyset = tink.json_proto_keyset_format.serialize(
            cls.handle, secret_key_access.TOKEN
        )
        cls.primitive = cls.handle.primitive(streaming_aead.StreamingAead)
        cls.plaintext = bytes((index * 31 + index // 251) % 256 for index in range(3 * SEGMENT_BYTES + 173))

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="veil-tink-interop-")
        self.root = pathlib.Path(self.temp.name)
        self.keyset_path = self.root / "test-keyset.json"
        self.keyset_path.write_text(self.keyset)
        self.plain_path = self.root / "original.bin"
        self.plain_path.write_bytes(self.plaintext)

    def tearDown(self):
        self.temp.cleanup()

    def run_tool(self, *args, succeeds=True):
        result = subprocess.run(
            [str(TOOL.resolve()), *map(str, args)],
            capture_output=True,
            check=False,
        )
        if succeeds and result.returncode != 0:
            self.fail(result.stderr.decode("utf-8", errors="replace"))
        if not succeeds:
            self.assertNotEqual(result.returncode, 0)
        return result

    def test_python_encrypts_cpp_decrypts_with_stream_aad(self):
        ciphertext = self.root / "python.enc"
        with ciphertext.open("wb") as output:
            with self.primitive.new_encrypting_stream(output, AAD) as encrypting:
                encrypting.write(self.plaintext)
        decrypted = self.root / "cpp.dec"
        self.run_tool("decrypt", self.keyset_path, AAD.hex(), ciphertext, decrypted)
        self.assertEqual(hashlib.sha256(self.plaintext).digest(), hashlib.sha256(decrypted.read_bytes()).digest())

    def test_cpp_encrypts_python_decrypts_with_stream_aad(self):
        ciphertext = self.root / "cpp.enc"
        self.run_tool("encrypt", self.keyset_path, AAD.hex(), self.plain_path, ciphertext)
        with ciphertext.open("rb") as source:
            with self.primitive.new_decrypting_stream(source, AAD) as decrypting:
                plaintext = read_all(decrypting)
        self.assertEqual(self.plaintext, plaintext)

    def test_cpp_authenticated_random_access_reads_multiple_segments(self):
        ciphertext = self.root / "cpp.enc"
        self.run_tool("encrypt", self.keyset_path, AAD.hex(), self.plain_path, ciphertext)
        ranges = ((0, 37), (SEGMENT_BYTES - 37, 97), (SEGMENT_BYTES + 13, 211),
                  (2 * SEGMENT_BYTES - 51, 153), (len(self.plaintext) - 173, 173))
        for offset, count in ranges:
            with self.subTest(offset=offset, count=count):
                output = self.root / f"range-{offset}.bin"
                self.run_tool("range", self.keyset_path, AAD.hex(), ciphertext, offset, count, output)
                self.assertEqual(self.plaintext[offset:offset + count], output.read_bytes())

    def test_cpp_rejects_wrong_aad_and_truncation(self):
        ciphertext = self.root / "python.enc"
        with ciphertext.open("wb") as output:
            with self.primitive.new_encrypting_stream(output, AAD) as encrypting:
                encrypting.write(self.plaintext)
        wrong_aad_output = self.root / "wrong-aad.bin"
        self.run_tool("decrypt", self.keyset_path, canonical_aad(*FIELDS[:-1], "thumbnail").hex(),
                      ciphertext, wrong_aad_output, succeeds=False)
        truncated = self.root / "truncated.enc"
        truncated.write_bytes(ciphertext.read_bytes()[:-1])
        truncated_output = self.root / "truncated.bin"
        self.run_tool("decrypt", self.keyset_path, AAD.hex(), truncated, truncated_output, succeeds=False)

    def test_aad_encoding_is_unambiguous_and_versioned(self):
        self.assertNotEqual(canonical_aad("a|b", "c", "d", "e", "original"),
                            canonical_aad("a", "b|c", "d", "e", "original"))
        self.assertTrue(AAD.startswith(b"veil-object-v1\0"))
        self.assertNotEqual(canonical_aad(*FIELDS), canonical_aad(*FIELDS[:-1], "thumbnail"))


if __name__ == "__main__":
    unittest.main()
