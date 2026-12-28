import os
import subprocess
import uuid
import getpass
from pathlib import Path
from types import SimpleNamespace

import psycopg
from psycopg import sql

from app.core.config import settings as s
from app.services.originals import protect, unprotect, read_original


def counts(db):
    names = db.execute(
        "SELECT tablename FROM pg_tables "
        "WHERE schemaname='public'"
    ).fetchall()

    if not names:
        raise SystemExit("No public tables")

    return {
        n: db.execute(
            sql.SQL("SELECT count(*) FROM public.{}").format(
                sql.Identifier(n)
            )
        ).fetchone()[0]
        for n, in names
    }


def main():
    if (
        s.APP_ENV != "development"
        or s.DB_NAME != "medrag_db"
        or s.DB_HOST not in ("localhost", "127.0.0.1")
    ):
        raise SystemExit("Local synthetic development only")

    cfg = dict(
        host=s.DB_HOST,
        port=s.DB_PORT,
        user=s.DB_USER,
        password=s.DB_PASSWORD
    )

    uid = uuid.uuid4().hex
    name = "medrag_drill_" + uid
    target = sql.Identifier(name)

    with psycopg.connect(dbname=s.DB_NAME, **cfg) as src:

        src.execute(
            "SET TRANSACTION ISOLATION LEVEL "
            "REPEATABLE READ, READ ONLY"
        )

        major = src.info.server_version // 10000

        pg = (
            Path(os.environ["ProgramFiles"])
            / "PostgreSQL"
            / str(major)
            / "bin"
        )

        if not all(
            (pg / f"{x}.exe").exists()
            for x in ("pg_dump", "pg_restore")
        ):
            raise SystemExit(
                f"Missing PostgreSQL tools in {pg}"
            )

        def run(tool, *args, data=None):
            return subprocess.run(
                [
                    str(pg / (tool + ".exe")),
                    "-w",
                    "-h", s.DB_HOST,
                    "-p", str(s.DB_PORT),
                    "-U", s.DB_USER,
                    *args
                ],
                env=dict(
                    os.environ,
                    PGPASSWORD=s.DB_PASSWORD
                ),
                input=data,
                check=True,
                stdout=subprocess.PIPE
            ).stdout

        snap = src.execute(
            "SELECT pg_export_snapshot()"
        ).fetchone()[0]

        expected = counts(src)

        raw = run(
            "pg_dump",
            "-Fc",
            "--snapshot=" + snap,
            "-d", s.DB_NAME
        )

    folder = (
        Path(os.environ["LOCALAPPDATA"])
        / "MedragBackups"
    )

    folder.mkdir(exist_ok=True)

    path = folder / (name + ".dump.dpapi")

    path.write_bytes(protect(raw))

    del raw

    archive = unprotect(path.read_bytes())

    print("Encrypted backup:", path)

    admin = cfg.copy()

    with psycopg.connect(
        dbname="postgres", **cfg
    ) as db:

        allowed = db.execute(
            "SELECT rolcreatedb OR rolsuper "
            "FROM pg_roles WHERE rolname=current_user"
        ).fetchone()[0]

        if not allowed:
            admin.update(
                user="postgres",
                password=getpass.getpass(
                    "Local postgres password: "
                )
            )

    with psycopg.connect(
        dbname="postgres",
        autocommit=True,
        **admin
    ) as db:

        db.execute(
            sql.SQL(
                "CREATE DATABASE {} OWNER {} TEMPLATE template0"
            ).format(
                target,
                sql.Identifier(s.DB_USER)
            )
        )

        try:
            run(
                "pg_restore",
                "--no-owner",
                "--no-privileges",
                "--single-transaction",
                "-d", name,
                data=archive
            )

            with psycopg.connect(
                dbname=name, **cfg
            ) as restored:

                if counts(restored) != expected:
                    raise SystemExit("Table counts differ")

                print("Matched public tables:", len(expected))

                n = 0

                for patient_id, rx, pack, digest, key, nonce, body in restored.execute(
                    "SELECT patient_id, prescription_id, scan_id, digest, "
                    "wrapped_key, nonce, ciphertext "
                    "FROM original_images"
                ):
                    row = SimpleNamespace(
                        patient_id=patient_id,
                        digest=digest,
                        wrapped_key=key,
                        nonce=nonce,
                        ciphertext=body
                    )

                    read_original(
                        row,
                        "rx" if rx is not None else "pack",
                        rx if rx is not None else pack,
                        digest
                    )

                    n += 1

                print("Images verified:", n)

        finally:
            db.execute(
                sql.SQL("DROP DATABASE {}").format(target)
            )

    print("RESTORE DRILL PASS")


if __name__ == "__main__":
    main()
