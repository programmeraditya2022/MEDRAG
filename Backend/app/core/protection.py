from threading import BoundedSemaphore

from fastapi import Depends, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.datastructures import MutableHeaders
from app.api.dependencies import get_current_user


def capacity(size):
    slots = BoundedSemaphore(size)

    async def acquire(user=Depends(get_current_user)):
        if not slots.acquire(blocking=False):
            raise HTTPException(
                429, "Service busy",
                headers={"Retry-After": "5"}
            )
        try:
            yield
        finally:
            slots.release()

    return acquire


ocr_slot = capacity(2)
search_slot = capacity(2)


class Privacy:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        async def secure(message):
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                headers["Cache-Control"] = "no-store"
                headers["X-Content-Type-Options"] = "nosniff"
            await send(message)

        await self.app(scope, receive, secure)


async def invalid(request, exc):
    fields = {
        "email", "password", "username",
        "full_name", "file", "language",
        "question", "confirmed", "packaging_type"
    }

    errors = []

    for e in exc.errors()[:10]:
        loc = e.get("loc", ())
        name = (
            loc[1]
            if len(loc) > 1 and loc[1] in fields
            else "field"
        )

        errors.append({
            "loc": ["request", name],
            "msg": "Invalid or missing value"
        })

    return JSONResponse(
        {"detail": errors},
        status_code=422
    )


def install(app):
    app.add_middleware(Privacy)
    app.add_exception_handler(
        RequestValidationError,
        invalid
    )
