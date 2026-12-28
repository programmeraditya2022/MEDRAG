import pytest
from app.core import auth_limit


@pytest.fixture(autouse=True)
def isolated_auth_limits(monkeypatch):
    monkeypatch.setattr(
        auth_limit,
        "guard",
        auth_limit.Throttle()
    )
