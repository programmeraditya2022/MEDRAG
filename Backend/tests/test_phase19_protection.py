import asyncio

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from app.core.protection import capacity, install


def test_private_errors():
    app = FastAPI()
    install(app)

    @app.get("/")
    def check(password: int):
        return True

    with TestClient(app) as c:
        r = c.get("/?password=private-example")

        assert r.status_code == 422
        assert "private-example" not in r.text
        assert r.headers["cache-control"] == "no-store"
        assert r.headers["x-content-type-options"] == "nosniff"


def test_capacity():
    async def run():
        slot = capacity(1)
        a = slot(None)

        await anext(a)

        try:
            await anext(slot(None))

        except HTTPException as e:
            assert e.status_code == 429
            assert e.headers["Retry-After"] == "5"

        else:
            raise AssertionError("Exceeded capacity")

        await a.aclose()

        b = slot(None)
        await anext(b)
        await b.aclose()

    asyncio.run(run())
