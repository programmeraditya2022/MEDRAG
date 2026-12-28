from unittest.mock import patch
from fastapi import FastAPI, Request, Response
from fastapi.testclient import TestClient
from app.core import auth_limit as limits


def test_throttle():
    app = FastAPI()

    @app.post("/")
    def attempt(
        request: Request,
        response: Response,
        email: str | None = None
    ):
        limits.protect(request, response, email)
        return True

    now = [0]

    with patch.object(
        limits, "guard", limits.Throttle(lambda: now[0])
    ):
        with TestClient(app) as c:

            for _ in range(8):
                r = c.post("/?email=Demo")
                assert r.status_code == 200
                assert r.headers["cache-control"] == "no-store"

            r = c.post("/?email=demo")
            assert r.status_code == 429
            assert r.headers["retry-after"] == "60"

            for i in range(21):
                assert c.post(f"/?email={i}").status_code == 200

            assert c.post("/?email=other").status_code == 429

            for _ in range(10):
                assert c.post("/").status_code == 200

            assert c.post("/").status_code == 429

            now[0] = 60
            assert c.post("/?email=demo").status_code == 200
