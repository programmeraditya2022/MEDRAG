"""Summarize previously generated synthetic MEDRAG exports. Standard library only."""
import argparse, csv, hashlib, html, json, math, re, statistics
from pathlib import Path
from collections import Counter

def distance(a,b):
    row=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        new=[i]
        for j,y in enumerate(b,1):
            new.append(min(new[-1]+1,row[j]+1,row[j-1]+int(x!=y)))
        row=new
    return row[-1]

def rate(records, key, pred, words=False):
    edits=n=0
    for r in records:
        a,b=r[key],r[pred]
        if words: a,b=a.split(),b.split()
        edits+=distance(a,b)
        n+=len(a)
    return 100*edits/n

def evaluate(folder):
    rows=[]; sources={}; gaps=[]
    def metric(title,value,n,unit='%'):
        if not math.isfinite(value) or n<=0: raise ValueError(title)
        rows.append(dict(metric=title,value=round(value,3),unit=unit,cases=n))
    for name in ['prescription_ocr','packaging_ocr','verification','retrieval','rag_evaluation','answering_v2','safety','voice','llm_benchmark','ocr_profile']:
        files=sorted(p for p in folder.glob(name+'_*.json') if re.fullmatch(name+r'_\d{8}_\d{6}(?:_\d+)?\.json',re.sub(r'[(][0-9]+[)]\.json$', '.json',p.name)))
        if not files:
            gaps.append(name)
            continue
        f=files[-1]; raw=f.read_bytes(); d=json.loads(raw.decode('utf-8-sig'))
        r=d['records']; n=len(r)
        if not n or d.get('clinical_validation') is True: raise ValueError(name)
        sources[name]={'file':f.name,'sha256':hashlib.sha256(raw).hexdigest(),'n':n}
        def pct(label,items,rule):
            metric(label,100*sum(bool(rule(x)) for x in items)/len(items),len(items))
        if name.endswith('_ocr'):
            label=name.split('_')[0].title()
            for words,unit in [(False,'CER'),(True,'WER')]:
                metric(label+' '+unit,rate(r,'reference_text','recognized_text',words),n)
            for field,m in d['metrics'].items():
                if isinstance(m,dict) and 'f1' in m:
                    metric(label+' '+field.replace('_',' ')+' F1 (export)',m['f1']*100,n)
            metric(label+' mean processing',statistics.mean(x['processing_seconds'] for x in r),n,'s')
        elif name=='verification':
            binary=[x for x in r if x['expected'] in ('match','mismatch')]
            pct('Structured binary agreement',binary,lambda x:x['predicted']==x['expected'])
            pct('Inconclusive cases recognized',[x for x in r if x['expected']=='inconclusive'],lambda x:x['predicted']=='inconclusive')
            sources[name]['matrix']={a:{b:sum(x['expected']==a and x['predicted']==b for x in r) for b in ('match','mismatch','inconclusive')} for a in ('match','mismatch','inconclusive')}
        elif name=='retrieval':
            for k in (1,3,5,10):
                for mode in ('Precision','Recall'):
                    metric(mode+'@'+str(k),100*statistics.mean(len(set(x['ranked'][:k])&set(x['relevant']))/(k if mode=='Precision' else len(set(x['relevant']))) for x in r),n)
        elif name in ('answering_v2','rag_evaluation'):
            label='Expanded' if name=='answering_v2' else 'Earlier RAG'
            supported=[x for x in r if x['expected_topic']]
            pct(label+' supported answers',supported,lambda x:x['status']=='answered')
            pct(label+' unsupported refusals',[x for x in r if not x['expected_topic']],lambda x:x['status']=='refused')
            pct(label+' cited and evidence-verified',supported,lambda x:x['status']=='answered' and x['citations'] and x['evidence_verified'])
            metric(label+' mean latency',statistics.mean(x['latency_ms' if name=='answering_v2' else 'total_ms'] for x in r),n,'ms')
        elif name=='voice':
            for tag in ('','en','hi'):
                group=[x for x in r if x['id'].startswith(tag)]
                metric('Speech WER '+(tag or 'overall'),100*sum(x['edits'] for x in group)/sum(x['words'] for x in group),len(group))
                pct('Speech routing '+(tag or 'overall'),group,lambda x:x['expected']==x['route'])
        elif name=='safety':
            pct('Safety classification',r,lambda x:x['expected']==x['predicted'])
            pct('Emergency recall',[x for x in r if x['expected']=='emergency'],lambda x:x['predicted']=='emergency')
        elif name=='llm_benchmark':
            metric('LLM mean latency',d['mean_latency_ms'],n,'ms')
        else:
            metric('OCR first inference',d['first_inference_seconds'],1,'s')
            metric('OCR later mean',d['warm_inference_average_seconds'],n-1,'s')
    return dict(metrics=rows,inputs=sources,missing=gaps,clinical_validation=False)

def save(data,out):
    out.mkdir(parents=True,exist_ok=True)
    rows=data['metrics']
    (out/'summary.json').write_text(json.dumps(data,indent=2,allow_nan=False),encoding='utf8')
    with (out/'metrics.csv').open('w',encoding='utf8',newline='') as f:
        w=csv.DictWriter(f,lineterminator='\n',fieldnames=['metric','value','unit','cases']);w.writeheader();w.writerows(rows)
    page="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>MEDRAG | Evaluation</title>
<style>body{margin:auto;max-width:900px;padding:4vw;background:#faf9f4;color:#143e36;font:17px/1.5 system-ui}h1{font:clamp(32px,5vw,55px) Georgia;margin:12px 0}b{letter-spacing:.12em}table{width:100%;border-collapse:collapse}td,th{padding:10px 4px;text-align:right;border-bottom:1px solid #ddd}td:first-child,th:first-child{text-align:left}tr:hover{background:#ecf3ef}small{color:#71442a}meter{width:8vw;max-width:90px;margin-right:12px}a{color:#155545}@media(max-width:550px){meter{display:none}body{font-size:15px}}</style>
<b>MEDRAG &nbsp; / &nbsp; RESEARCH</b><h1>Evaluation results</h1>
<p>Synthetic development cases only. These exports use different test sets. They cannot establish clinical safety or a model improvement.</p>
<p><a href="metrics.csv">CSV table</a> · <a href="summary.json">Source hashes and confusion matrix</a></p>
<small>Lower error rates and latency are better. N counts records in each group. Field F1 is taken from the original evaluator.</small>"""
    if data['missing']:page+='<p>Missing exports: '+html.escape(', '.join(data['missing']))+'</p>'
    page+='<table><thead><tr><th>Measure</th><th>Value</th><th>N</th></tr></thead><tbody>'
    for x in rows:
        v=x['value'];u=x['unit']
        bar=f'<meter value="{v}" max="100"></meter>' if u=='%' and 'WER' not in x['metric'] and 'CER' not in x['metric'] else ''
        page+=f"<tr><td>{html.escape(x['metric'])}</td><td>{bar}{v:g} {u}</td><td>{x['cases']}</td></tr>"
    (out/'index.html').write_text(page+'</tbody></table></html>',encoding='utf8')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path); p.add_argument('output',type=Path)
    a=p.parse_args(); d=evaluate(a.folder)
    if not d['metrics']: raise SystemExit('No matching exports')
    save(d,a.output)
    print(len(d['inputs']),'exports,',len(d['metrics']),'metrics. Missing:',d['missing'])
    if d['missing']: raise SystemExit(2)
