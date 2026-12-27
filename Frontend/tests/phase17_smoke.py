"""Local synthetic account only. Read-only checks after login, no secrets logged."""
import getpass, json, urllib.request, urllib.error, urllib.parse
from pathlib import Path
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None
client = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
def get(path, token=None, data=None, allowed=(200,), port=5173):
    headers = {"Authorization":"Bearer "+token} if token else {}
    request=urllib.request.Request(f"http://127.0.0.1:{port}"+path, data=data,headers=headers)
    try:
        response=client.open(request,timeout=30)
    except urllib.error.HTTPError as exc:
        response=exc
    with response:
        if response.status not in allowed:
            raise SystemExit(f"STOP {path} HTTP {response.status}")
        print(path,response.status)
        return json.load(response) if response.status==200 else None
schema=get('/openapi.json',port=8025)
routes=sorted(m.upper()+" "+k for k,d in schema["paths"].items() for m in d)
expected=json.loads(Path(__file__).with_name("phase17-routes.json").read_text())
if routes!=expected:
    raise SystemExit("Route mismatch: "+str(sorted(set(routes)^set(expected))))
print(len(routes),"API methods match the Phase 16 export.")
prefix='/api/v1/'
for path in ['health','db-health']:
    get(prefix+path)
get(prefix+'auth/me',allowed=(401,403))
email=input("Synthetic account email: ").strip()
data=urllib.parse.urlencode(dict(username=email,password=getpass.getpass("Password: "))).encode()
token=get(prefix+'auth/login',data=data)['access_token']
user=get(prefix+'auth/me',token)
if user['email'].casefold()!=email.casefold():
    raise SystemExit("Unexpected account")
patient=get(prefix+'patients/me',token)
if patient['user_id']!=user['id']:
    raise SystemExit("Unexpected profile owner")
for path in ['prescriptions/','packaging/','profiles/','verifications/','reminders/notifications','reminders/schedules','caregivers/','rag/questions?language=en','rag/questions?language=hi']:
    result=get(prefix+path,token)
    if path=='reminders/schedules':
        rows=result if isinstance(result,list) else next((result[key] for key in ['items','results','schedules','data'] if isinstance(result.get(key),list)),None)
        if rows is None: raise SystemExit('Unknown schedule list shape')
        if rows:
            row=rows[0]
            sid=int(row.get('schedule_id') or row.get('id') or row['schedule']['id'])
            detail=get(prefix+path+'/'+str(sid),token)
            events=detail.get('events',detail.get('schedule',{}).get('events',detail.get('upcoming_events')))
            if not isinstance(events,list): raise SystemExit('Check schedule event fields: '+str(list(detail)))
            if events and not (events[0].get('scheduled_at') or events[0].get('due_at')): raise SystemExit('Check event time format')
        else: print('No schedules. Repeat after creating a test schedule.')
print('Live smoke passed. Check workflows separately.')
