import asyncio
from unittest.mock import AsyncMock
from app.core.body_limit import BodyLimit


def check(chunks, lengths=(), path="/upload", limit=5):
    async def endpoint(scope, receive, send):
        await send(await receive())

    scope = dict(
        type="http",
        method="POST",
        path=path,
        headers=[(b"content-length", x) for x in lengths],
    )

    receive = AsyncMock(side_effect=[
        dict(
            type="http.request",
            body=x,
            more_body=i+1 < len(chunks),
        )
        for i, x in enumerate(chunks)
    ])

    send = AsyncMock()

    asyncio.run(
        BodyLimit(endpoint, limit)(scope, receive, send)
    )

    return send.call_args_list[0].args[0]


def test_limits():
    assert check([], [b"6"])["status"] == 413
    assert check([b"abc", b"def"])["status"] == 413
    assert check([b"abcdef"], [b"2"])["status"] == 413
    assert check([b"ab", b"cde"])["body"] == b"abcde"
    assert check([b""], [b"0"])["body"] == b""
    assert check([], [b"x"])["status"] == 400
    assert check([], [b"1", b"1"])["status"] == 400
    assert check([b"a"], [b"2"])["status"] == 400
    assert check([], [b"1048577"], "/api/v1/voice/transcribe", 11000000)["status"] == 413
