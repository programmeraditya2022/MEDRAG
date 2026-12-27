import atexit
import json
import os
import queue
import subprocess
import threading

from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]

PYTHON = (
    ROOT
    / ".venv-retrieval"
    / "Scripts"
    / "python.exe"
)

WORKER = ROOT / "scripts" / "embedding_worker.py"


class LocalEmbeddingWorker:
    def __init__(self):
        self.process = None
        self.lock = threading.Lock()
        self.responses = None

    def start(self):
        if self.process and self.process.poll() is None:
            return

        if not PYTHON.exists():
            raise RuntimeError(
                "Retrieval environment unavailable"
            )

        environment = os.environ.copy()

        environment["HF_HUB_OFFLINE"] = "1"
        environment["PYTHONIOENCODING"] = "utf-8"
        environment["TOKENIZERS_PARALLELISM"] = "false"

        self.process = subprocess.Popen(
            [
                str(PYTHON),
                "-u",
                str(WORKER),
            ],
            cwd=str(ROOT),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=None,
            text=True,
            encoding="utf-8",
            bufsize=1,
            env=environment,
        )

        self.responses = queue.Queue()

        threading.Thread(
            target=self.read_output,
            args=(
                self.process,
                self.responses,
            ),
            daemon=True,
        ).start()

    @staticmethod
    def read_output(process, responses):
        try:
            for line in process.stdout:
                responses.put(line)
        finally:
            responses.put(None)

    def close(self):
        process = self.process
        self.process = None

        if process is None:
            return

        if process.poll() is None:
            process.terminate()

            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()

        if process.stdin:
            process.stdin.close()

        if process.stdout:
            process.stdout.close()

    def search(self, request):
        with self.lock:
            try:
                self.start()

                self.process.stdin.write(
                    json.dumps(
                        request,
                        ensure_ascii=True,
                    ) + "\n"
                )

                self.process.stdin.flush()

                line = self.responses.get(timeout=120)

                if line is None:
                    raise RuntimeError(
                        "Embedding worker stopped"
                    )

                response = json.loads(line)

                if not response.get("ok"):
                    raise RuntimeError(
                        "Embedding calculation failed"
                    )

                return response["result"]

            except Exception:
                self.close()
                raise


worker = LocalEmbeddingWorker()

atexit.register(worker.close)