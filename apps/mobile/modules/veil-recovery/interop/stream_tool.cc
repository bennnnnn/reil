#include <cerrno>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <fcntl.h>
#include <fstream>
#include <iostream>
#include <memory>
#include <string>
#include <sys/stat.h>
#include <unistd.h>

#include "absl/status/status.h"
#include "absl/status/statusor.h"
#include "tink/cleartext_keyset_handle.h"
#include "tink/config/global_registry.h"
#include "tink/json/json_keyset_reader.h"
#include "tink/streaming_aead.h"
#include "tink/streamingaead/streaming_aead_config.h"
#include "tink/util/buffer.h"
#include "tink/util/file_input_stream.h"
#include "tink/util/file_output_stream.h"
#include "tink/util/file_random_access_stream.h"

namespace {
using crypto::tink::CleartextKeysetHandle;
using crypto::tink::JsonKeysetReader;
using crypto::tink::StreamingAead;
using crypto::tink::StreamingAeadConfig;
using crypto::tink::util::Buffer;
using crypto::tink::util::FileInputStream;
using crypto::tink::util::FileOutputStream;
using crypto::tink::util::FileRandomAccessStream;

absl::Status CopyStream(crypto::tink::InputStream* input,
                        crypto::tink::OutputStream* output) {
  while (true) {
    const void* source = nullptr;
    auto available = input->Next(&source);
    if (!available.ok()) {
      if (absl::IsOutOfRange(available.status())) return output->Close();
      return available.status();
    }
    int offset = 0;
    while (offset < *available) {
      void* destination = nullptr;
      auto capacity = output->Next(&destination);
      if (!capacity.ok()) return capacity.status();
      const int length = std::min(*capacity, *available - offset);
      std::memcpy(destination, static_cast<const uint8_t*>(source) + offset,
                  length);
      output->BackUp(*capacity - length);
      offset += length;
    }
  }
}

bool DecodeHex(const std::string& hex, std::string* output) {
  if (hex.size() % 2 != 0) return false;
  output->clear();
  output->reserve(hex.size() / 2);
  auto digit = [](char c) -> int {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
  };
  for (size_t i = 0; i < hex.size(); i += 2) {
    const int high = digit(hex[i]);
    const int low = digit(hex[i + 1]);
    if (high < 0 || low < 0) return false;
    output->push_back(static_cast<char>((high << 4) | low));
  }
  return true;
}

absl::StatusOr<std::unique_ptr<StreamingAead>> LoadPrimitive(
    const std::string& keyset_path) {
  std::ifstream file(keyset_path);
  if (!file) return absl::NotFoundError("test keyset could not be opened");
  std::string serialized((std::istreambuf_iterator<char>(file)),
                         std::istreambuf_iterator<char>());
  auto reader = JsonKeysetReader::New(serialized);
  if (!reader.ok()) return reader.status();
  auto handle = CleartextKeysetHandle::Read(std::move(reader).value());
  if (!handle.ok()) return handle.status();
  return (*handle)->GetPrimitive<StreamingAead>(
      crypto::tink::ConfigGlobalRegistry());
}

absl::Status RunStream(bool encrypt, const std::string& keyset_path,
                       const std::string& aad_hex, const std::string& source,
                       const std::string& destination) {
  std::string aad;
  if (!DecodeHex(aad_hex, &aad)) return absl::InvalidArgumentError("invalid AAD hex");
  auto primitive = LoadPrimitive(keyset_path);
  if (!primitive.ok()) return primitive.status();
  const int input_fd = open(source.c_str(), O_RDONLY);
  if (input_fd < 0) return absl::NotFoundError("input file could not be opened");
  const int output_fd = open(destination.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0600);
  if (output_fd < 0) {
    close(input_fd);
    return absl::InternalError("output file could not be opened");
  }
  auto input = std::make_unique<FileInputStream>(input_fd);
  auto output = std::make_unique<FileOutputStream>(output_fd);
  if (encrypt) {
    auto encrypting = (*primitive)->NewEncryptingStream(std::move(output), aad);
    if (!encrypting.ok()) return encrypting.status();
    return CopyStream(input.get(), encrypting->get());
  }
  auto decrypting = (*primitive)->NewDecryptingStream(std::move(input), aad);
  if (!decrypting.ok()) return decrypting.status();
  return CopyStream(decrypting->get(), output.get());
}

absl::Status RunRange(const std::string& keyset_path, const std::string& aad_hex,
                      const std::string& source, int64_t offset, int count,
                      const std::string& destination) {
  std::string aad;
  if (!DecodeHex(aad_hex, &aad)) return absl::InvalidArgumentError("invalid AAD hex");
  auto primitive = LoadPrimitive(keyset_path);
  if (!primitive.ok()) return primitive.status();
  const int ciphertext_fd = open(source.c_str(), O_RDONLY);
  if (ciphertext_fd < 0) return absl::NotFoundError("ciphertext could not be opened");
  auto ciphertext = std::make_unique<FileRandomAccessStream>(ciphertext_fd);
  auto decrypting = (*primitive)->NewDecryptingRandomAccessStream(std::move(ciphertext), aad);
  if (!decrypting.ok()) return decrypting.status();
  auto buffer = Buffer::New(count);
  if (!buffer.ok()) return buffer.status();
  const auto status = (*decrypting)->PRead(offset, count, buffer.value().get());
  // Tink returns OUT_OF_RANGE when a read reaches the authenticated end of
  // the final segment, even when it has filled the requested buffer.
  if (!status.ok() && !absl::IsOutOfRange(status)) return status;
  std::ofstream output(destination, std::ios::binary | std::ios::trunc);
  if (!output) return absl::InternalError("range output could not be opened");
  output.write((*buffer)->get_mem_block(), (*buffer)->size());
  if (!output) return absl::InternalError("range output could not be written");
  return absl::OkStatus();
}
}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) {
    std::cerr << "usage: veil_stream_tool encrypt|decrypt|range ...\n";
    return 2;
  }
  auto registered = StreamingAeadConfig::Register();
  if (!registered.ok()) {
    std::cerr << registered << "\n";
    return 1;
  }
  const std::string operation = argv[1];
  absl::Status status;
  if ((operation == "encrypt" || operation == "decrypt") && argc == 6) {
    status = RunStream(operation == "encrypt", argv[2], argv[3], argv[4], argv[5]);
  } else if (operation == "range" && argc == 8) {
    status = RunRange(argv[2], argv[3], argv[4], std::stoll(argv[5]),
                      std::stoi(argv[6]), argv[7]);
  } else {
    std::cerr << "invalid arguments\n";
    return 2;
  }
  if (!status.ok()) {
    std::cerr << status << "\n";
    return 1;
  }
  return 0;
}
