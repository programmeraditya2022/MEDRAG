import hashlib
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import HTTPException

from app.models.profile import OriginalImage


def protect(key):
    import win32crypt

    return win32crypt.CryptProtectData(
        key, "MEDRAG v1", None, None, None, 1
    )


def unprotect(blob):
    import win32crypt

    return win32crypt.CryptUnprotectData(
        blob, None, None, None, 1
    )[1]


def context(patient_id, kind, source_id, digest):
    return (
        f"medrag:v1:{patient_id}:{kind}:{source_id}:{digest}"
    ).encode()


def store_original(db, source, kind, raw):
    db.flush()

    digest = hashlib.sha256(raw).hexdigest()

    if source.image_sha256 != digest or kind not in ("rx", "pack"):
        raise HTTPException(
            500, "Original image metadata mismatch"
        )

    key = AESGCM.generate_key(bit_length=256)
    nonce = os.urandom(12)

    aad = context(
        source.patient_id,
        kind,
        source.id,
        digest,
    )

    try:
        wrapped = protect(key)

        if unprotect(wrapped) != key:
            raise ValueError("Key verification failed")

    except Exception:
        raise HTTPException(
            503, "Windows image protection unavailable"
        ) from None

    original = OriginalImage(
        patient_id=source.patient_id,
        prescription_id=source.id if kind == "rx" else None,
        scan_id=source.id if kind == "pack" else None,
        digest=digest,
        wrapped_key=wrapped,
        nonce=nonce,
        ciphertext=AESGCM(key).encrypt(nonce, raw, aad),
    )

    db.add(original)


def read_original(row, kind, source_id, digest):
    if row.digest != digest:
        raise HTTPException(409, "Image metadata differs")

    try:
        key = unprotect(row.wrapped_key)

    except Exception:
        raise HTTPException(
            503,
            "Original unavailable to this Windows account",
        ) from None

    try:
        raw = AESGCM(key).decrypt(
            row.nonce,
            row.ciphertext,
            context(
                row.patient_id,
                kind,
                source_id,
                digest,
            ),
        )

    except (InvalidTag, ValueError):
        raise HTTPException(
            409, "Image integrity check failed"
        ) from None

    if hashlib.sha256(raw).hexdigest() != digest:
        raise HTTPException(409, "Image fingerprint differs")

    return raw