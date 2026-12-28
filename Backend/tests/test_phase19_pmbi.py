from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import pmbi as p


def test_pmbi(tmp_path, monkeypatch):

    path = tmp_path / "sample.csv"

    path.write_text(
        "source_name,source_reference,original_description,source_page,unit_size,strength_value,is_verified\n"
        "PMBI,2,Aceclofenac Tablets IP 100 mg,1,10's,100,False\n"
        "PMBI,3,Example,1,10,0.00001,False\n"
        "PMBI,4,Example,1,10,1,True\n"
        "PMBI,5,Example,1,10,1,False\n"
        "PMBI,5,Example,1,10,1,False\n"
    )

    assert p.lookup(path, "ACECLOfenac")["held"] == 4
    assert p.lookup(path, "Example")["matches"] == 0

    monkeypatch.setattr(p, "SOURCE", path)
    monkeypatch.setattr(
        p.settings, "APP_ENV", "development"
    )

    app = FastAPI()
    app.include_router(p.router)

    url = "/api/v1/medicines/reference/pmbi?q=2"

    with TestClient(app) as c:

        assert c.get(url).status_code == 401

        app.dependency_overrides[
            p.get_current_user
        ] = lambda: object()

        assert c.get(url).json()["items"][0]["is_verified"] is False

        monkeypatch.setattr(
            p.settings, "APP_ENV", "production"
        )

        assert c.get(url).status_code == 404
