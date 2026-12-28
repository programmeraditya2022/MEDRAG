"""Small local read-only health probe. No patient requests or redirects."""
from concurrent.futures import ThreadPoolExecutor
import json, http.client, time, statistics, math
def one(port):
    c=http.client.HTTPConnection('127.0.0.1',port,timeout=8)
    start=time.perf_counter()
    try:
        c.request('GET','/api/v1/health')
        r=c.getresponse()
        data=json.loads(r.read(16384))
        if r.status!=200 or data.get('status')!='healthy' or data.get('service')!='MEDRAG' or data.get('environment')!='development':
            raise ValueError('Unexpected health response')
        return (time.perf_counter()-start)*1000
    except (OSError,ValueError,http.client.HTTPException,AttributeError):
        return None
    finally: c.close()
def probe():
    results={}
    for port in (8025,5173):
        with ThreadPoolExecutor(max_workers=4) as pool:
            samples=list(pool.map(one,[port]*20))
        ok=sorted(t for t in samples if t is not None)
        results[str(port)]=dict(attempts=20,errors=20-len(ok),median_ms=round(statistics.median(ok),2) if ok else None,p95_ms=round(ok[math.ceil(.95*len(ok))-1],2) if ok else None)
    return results
if __name__=='__main__':
    data=probe()
    print(json.dumps(data,indent=2))
    if any(row['errors'] for row in data.values()): raise SystemExit(1)
