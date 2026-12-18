# Veil streaming format interoperability fixture

This isolated test tool verifies Tink Streaming AEAD compatibility between the pinned Python and C++ libraries. It handles only generated synthetic bytes and a per-test cleartext keyset; neither is an application upload path or a production key-management design.

The profile uses `AES128_GCM_HKDF_1MB`. Associated data is UTF-8 fields encoded as `veil-object-v1\0` followed by five 32-bit big-endian byte lengths and the field bytes in this order: account ID, file ID, version ID, resource ID, resource role. Roles are `original`, `thumbnail`, or `preview`. AAD is authenticated and must be supplied again for decryption.

## Run

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --target veil_stream_tool --parallel
uv run --python 3.12 --project . python -m unittest -v interop_test
```

Tink C++ is pinned to 3.0.0 by a SHA-256 checked archive in `CMakeLists.txt`. Python is pinned to Tink 1.16.1 in `pyproject.toml`. This fixture does not yet establish Android/Objective-C++ interoperability, random-access rejection at every corruption boundary, iOS packaging, or physical-device behavior.
