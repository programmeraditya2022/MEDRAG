from starlette.responses import JSONResponse


class BodyLimit:
    def __init__(self, app, limit=11 * 1024 * 1024):
        self.app = app
        self.limit = limit

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] not in ("POST", "PUT", "PATCH"):
            return await self.app(scope, receive, send)

        limit = self.limit
        if scope["path"].rstrip("/").endswith("/voice/transcribe"):
            limit = min(limit, 1024 * 1024)

        async def reject(code):
            detail = "Request too large" if code == 413 else "Invalid Content-Length"
            await JSONResponse({"detail": detail}, code)(scope, receive, send)

        lengths = [v for k, v in scope["headers"] if k.lower() == b"content-length"]

        if lengths:
            value = lengths[0]
            if len(lengths) != 1 or not value.isdigit() or len(value) > 20:
                return await reject(400)
            if int(value) > limit:
                return await reject(413)

        data = bytearray()

        while True:
            message = await receive()

            if message["type"] == "http.disconnect":
                return

            chunk = message.get("body", b"")

            if len(data) + len(chunk) > limit:
                return await reject(413)

            data.extend(chunk)

            if not message.get("more_body", False):
                break

        if lengths and len(data) != int(value):
            return await reject(400)

        async def replay():
            nonlocal data

            if data is None:
                return await receive()

            body = bytes(data)
            data = None

            return {
                "type": "http.request",
                "body": body,
                "more_body": False,
            }

        await self.app(scope, replay, send)
