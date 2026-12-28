from collections import deque
from hashlib import sha256
from math import ceil
from threading import Lock
from time import monotonic

from fastapi import HTTPException, Request, Response


class Throttle:
    def __init__(self, clock=monotonic):
        self.clock = clock
        self.events = {}
        self.lock = Lock()

    def check(self, group, key, limit):
        with self.lock:
            now = self.clock()
            k = (group, key)

            if k not in self.events and len(self.events) >= 4096:
                self.events = {
                    i: q for i, q in self.events.items()
                    if q and q[-1] > now - 60
                }

                if len(self.events) >= 4096:
                    raise HTTPException(
                        429, "Busy",
                        headers={"Retry-After": "60"}
                    )

            q = self.events.setdefault(k, deque())

            while q and q[0] <= now - 60:
                q.popleft()

            if len(q) >= limit:
                wait = max(1, ceil(q[0] + 60 - now))
                raise HTTPException(
                    429, "Too many requests",
                    headers={"Retry-After": str(wait)}
                )

            q.append(now)


guard = Throttle()


def protect(request: Request, response: Response, email=None):
    ip = request.client.host if request.client else "unknown"

    if email is None:
        guard.check("register", ip, 10)
    else:
        guard.check("login", ip, 30)
        key = sha256(email.strip().lower().encode()).digest()
        guard.check("account", key, 8)

    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
