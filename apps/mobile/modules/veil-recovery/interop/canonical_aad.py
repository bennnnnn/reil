"""Canonical, unambiguous AAD encoding for Veil's versioned resources."""

from __future__ import annotations

import struct

_PREFIX = b"veil-object-v1\0"
_ROLES = {"original", "thumbnail", "preview"}


def canonical_aad(
    account_id: str,
    file_id: str,
    version_id: str,
    resource_id: str,
    role: str,
) -> bytes:
    """Length-prefix each UTF-8 field to prevent delimiter ambiguity."""
    if role not in _ROLES:
        raise ValueError("unsupported resource role")
    fields = (account_id, file_id, version_id, resource_id, role)
    encoded = [field.encode("utf-8", errors="strict") for field in fields]
    if any(not value or len(value) > 0xFFFFFFFF for value in encoded):
        raise ValueError("associated-data fields must be non-empty and bounded")
    return _PREFIX + b"".join(struct.pack(">I", len(value)) + value for value in encoded)


def aad_hex(*fields: str) -> str:
    return canonical_aad(*fields).hex()
