"""Compile versioned official-source research snapshots into relational seed data and readable dossiers.
Usage: python scripts/import_reference.py /path/to/collection (contains bamco-... directories).
Never overwrite information already entered in the hosted database.
"""
import glob, hashlib, json, re, shutil, sys
from pathlib import Path
from collections import defaultdict
root=Path(sys.argv[1])
project=Path(__file__).resolve().parents[1]
def load(file):
    return json.loads(file.read_text())
def dump(path,data):
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
def get(area,name):
    path=root/('bamco-'+area)/(name+'.json')
    return load(path) if path.exists() else []
def key(*values):
    return hashlib.sha256('|'.join(map(str,values)).encode()).hexdigest()[:20]
def rn(n):
    return str(n).replace('13H','13-H').upper()
rows=defaultdict(dict)
def put(t,identifier,**data):
    rows[t][identifier]={'id':identifier,**{k:v for k,v in data.items() if v is not None and v!=''}}
    return identifier
def source(url,title,pdf=None):
    if not url:return None
    ident='src-'+key(url)
    if ident not in rows['official_sources']:
        put('official_sources',ident,name=title,url=url,pdf=pdf or (url if '.pdf' in url.lower() or 't=pdf' in url else None),checked='2026-11-27')
    return ident
def version(n,name,url,**fields):
    r='R'+rn(n);ident='v-'+key(r,name)
    if ident not in rows['regulation_versions']:
        put('regulation_versions',ident,regulation_id=r,name=name,source_id=source(url,r+' · '+name,fields.pop('pdf',None)),review='pending',**fields)
    return ident
catalog=get('catalog','catalog');intro=get('bom','introductions');corpus=defaultdict(list); fingerprints={}
for r in catalog:
    n=r['number'];rid='R'+n;i=intro.get(n,{})
    sid=source(r['source'],'ثبت معاهده سازمان ملل · UN R'+n,r.get('depositary_pdf'))
    put('regulations',rid,number=n,name=r['fa'],en=r['en'],summary=i.get('purposeFa') or r['fa'],topic=i.get('engineeringFa'),level=i.get('approvalLevelFa'),scope=i.get('scopeFa'),status=r['status_fa'],series=r.get('series'),source_id=sid,review='pending')
    for cat in r['categories']:
        cid=put('categories','cat-'+key(cat),name=cat);put('regulation_categories',key(rid,cid),regulation_id=rid,category_id=cid)
    if r.get('entry_date'):version(n,'ثبت اولیه نزد امین معاهده',r['source'],date=r['entry_date'],difference='تاریخ اجرای اولیه مقرره',replacement=('R'+r['replacement_numbers'][0] if r.get('replacement_numbers') else None))
    if i.get('scopeFa'):
        src=i.get('source',{});url=src.get('scopeSource') or src.get('titleSource') or r['source']
        put('regulation_applicability',key(rid,'scope'),regulation_id=rid,name=i['scopeFa'],scope=i.get('constraintsFa'),source_id=source(url,rid+' · دامنه شمول'))
    if r.get('applicability_source'):
        version(n,'یادداشت وضعیت کاربرد',r['applicability_source'],difference=r['status_fa']+' '+', '.join('UN R'+s for s in r.get('related_numbers',[])))
put('categories','cat-'+key('سیستم تعلیق'),name='سیستم تعلیق')
for v in get('catalog','versions'):
    n=rn(v['number']);name=v.get('symbol') or v.get('reference') or v['description']
    if v.get('description') and v['description']!=name:name+=' · '+v['description']
    version(n,name,v.get('source') or v['status_source'],series=v.get('series'),date=v.get('entry_date'),supplement=v.get('supplement'),corrigendum=v.get('corrigendum'),difference=(v.get('description') or '')+(' · تاریخ پیش‌بینی‌شده و تأییدنشده '+v['forecast_date'] if v.get('forecast_date') else ''))
for area,folder,dest in [('texts','un-shards','un'),('gap','shards','archive'),('texts','shards','oj')]:
    for file in sorted((root/('bamco-'+area)/folder).glob('*.json')):
        d=load(file);ed=d['edition'];n=rn(ed['reg']);path='/corpus/'+dest+'/'+n+'.json'
        target=project/'public'/path.lstrip('/');dump(target,d)
        fingerprints[path]=hashlib.sha256(target.read_bytes()).hexdigest()
        version(n,ed['version'],ed['source'],pdf=ed.get('pdf'),difference=ed.get('editionText') or ed.get('coverage'))
        corpus[n].append({'path':path,'label':ed['version'],'sections':len(d['rows'])})
dump(project/'public/corpus/index.json',corpus)
dump(project/'domain/official-hashes.json',fingerprints)
for ed in get('texts','unece-editions'):
    version(ed['reg'],ed['version'],ed['source'],pdf=ed.get('pdf'))
bom=get('bom','taxonomy');changeNames={c['key']:c['fa'] for c in bom['changeTypes']}
for t,parent,sourcekey in [('systems',None,None),('subsystems','system_id','systemId'),('assemblies','subsystem_id','subsystemId')]:
    for a in bom[t]:put(t,a['id'],name=a['fa'],en=a['en'],**({parent:a[sourcekey]} if parent else {}))
def join(values):
    return '، '.join(str(v) for v in values if v is not None and v!='') if isinstance(values,list) else values
for c in bom['components']:
    put('components',c['id'],name=c['fa'],en=c['en'],assembly_id=c['assemblyId'],sensitivity='بررسی‌نشده',changes=join([changeNames[k] for k in c['changeTypes']]))
    for p in c['parameters']:put('component_parameters',key(c['id'],p['key']),component_id=c['id'],name=p['fa'],en=p['en'],unit=p.get('unit'))
for sys in bom['systems']:
    sid='aggregate/'+sys['id'];ssid=put('subsystems',sid,name='مجموعه کامل',en='Complete system',system_id=sys['id'])
    assembly=put('assemblies',sid,name=sys['fa']+' (کامل)',en=sys['en']+' assembly',subsystem_id=ssid)
    cid=put('components',sid,name='کل سیستم '+sys['fa'],en=sys['en']+' system',assembly_id=assembly,sensitivity='بررسی‌نشده',changes=join(list(changeNames.values())))
    for c in bom['components']:
        if c['systemId']==sys['id']:put('dependencies',key(cid,c['id']),component_id=cid,dependent_id=c['id'],name='عضویت در ساختار مرجع سیستم؛ شمول در BOM خودرو باید بررسی شود.',review='pending')
for d in bom['dependencies']:put('dependencies',key(d['fromId'],d['toId']),component_id=d['fromId'],dependent_id=d['toId'],name=d['reasonFa'],review='pending')
put('systems','vehicle-attributes',name='مشخصات ثبت‌شده خودرو',en='Vehicle attributes')
put('subsystems','vehicle-registration',name='شناسه‌ها و مشخصات تأیید',en='Type approval characteristics',system_id='vehicle-attributes')
put('assemblies','registered-characteristics',name='مشخصات ثبتی',en='Registered parameters',subsystem_id='vehicle-registration')
for p in bom['vehicleProperties']:
    cid='property-'+p['key'];put('components',cid,name=p['fa'],en=p['en'],assembly_id='registered-characteristics',sensitivity='بررسی‌نشده',changes=join([changeNames[k] for k in p['changeTypes']]))
    put('component_parameters',key(cid,p['key']),component_id=cid,name=p['fa'],en=p['en'],unit=p.get('unit'))
national=get('national','national')
for n in national['mappings']+national['equivalences']:
    ident='inso-'+key(n['number']);sid=source(n['source_url'],'انتشارات سازمان ملی استاندارد · ویرایش ۱۴۰۳ · نسخه میزبانی‌شده در پایگاه ثالث')
    existing=rows['national_standards'].get(ident,{})
    put('national_standards',ident,number=n['number'],name=n['title'],edition='ارجاع در INSO 6924:2025',category=join(n.get('vehicle_groups')) or existing.get('category'),status=n['requirement_status'],foreign_terms=n.get('foreign_certificate') or existing.get('foreign_terms'),testing=n.get('test_location'),witness=n.get('witness'),clause=n['clause'],source_id=sid,checked=n['checked_at'],review='pending')
    put('national_mappings',key(ident,n['regulation'],n['clause']),national_id=ident,regulation_id='R'+rn(n['regulation']),edition=n.get('accepted_series'),condition=n['relation']+' · '+(n.get('foreign_certificate') or n.get('requirement_status') or ''),clause=n['clause'],source_id=sid,review='pending')
dump(project/'public/assets/national-guidance.json',national['national_guidance']+national['administrative_guidance'])
fields={(x['reg'],x['version'],x['title']):x for x in get('texts','test-fields')}
for x in get('texts','knowledge')+get('mappings','knowledge-extra')+get('texts','test-gap')+get('texts','test-gap-notes'):
    vid=version(x['reg'],x['version'],x['source']);sid=source(x['source'],x['version']);rid='R'+rn(x['reg']);ident=key(vid,x['clause'],x['title'])
    cid=put('regulation_clauses','c-'+ident,version_id=vid,number=x['clause'],name=x['titleFa'] or x['title'],kind=('verification_note' if x in get('texts','test-gap-notes') else x['kind']),body=x['text'],source_id=sid,review='pending')
    if x['kind']=='test':
        more=fields.get((x['reg'],x['version'],x['title']),{})
        tid=put('tests','t-'+ident,regulation_id=rid,version_id=vid,name=x['titleFa'] or x['title'],en=x['title'],objective=more.get('objective'),method=more.get('method') or x['text'],equipment=more.get('equipment'),conditions=more.get('conditions'),acceptance=more.get('acceptance'),samples=more.get('sample'),destructive=more.get('destructive'),level=more.get('level'),clause=x['clause']+' '+(more.get('additionalClauses') or ''),source_id=sid,review='pending')
        put('test_requirements',key(tid,cid),test_id=tid,clause_id=cid,name=x['titleFa'] or x['title'])
for x in get('mappings','test-bank'):
    vid=version(x['reg'],x['version'],x['source']);sid=source(x['source'],x['version']);rid='R'+rn(x['reg']);ident=key(vid,x['clause'],x['title'])
    def val(k):
        text=(join(x.get(k)) or '')[:4500];e=x.get('fields',{}).get(k,{})
        return text+('  ['+e['clause']+']' if text and e.get('clause') else '')
    for field,ev in x.get('fields',{}).items():
        if not ev.get('text') or not ev.get('clause'):continue
        cs=source(ev.get('source') or x['source'],x['version']+' · '+ev['clause'])
        cid=put('regulation_clauses','c-'+key(vid,ev['clause'],ev['text']),version_id=vid,number=ev['clause'],name=x.get('titleFa') or x['title'],kind=field,body=ev['text'],source_id=cs,review='pending')
        put('test_requirements',key(ident,cid),test_id='t-'+ident,clause_id=cid,name=x.get('titleFa') or x['title'])
    put('tests','t-'+ident,regulation_id=rid,version_id=vid,name=x.get('titleFa') or x['title'],en=x['title'],objective=val('purpose'),method=val('method'),conditions=val('conditions'),equipment=val('equipment'),samples=val('samples'),acceptance=val('acceptance'),level=x.get('level'),destructive=x.get('destructive'),clause=x['clause'],source_id=sid,review='pending')
for kind in ('mappings','rules'):
    for x in get('mappings',kind)+get('mappings',kind+'-extra')+(get('mappings','mappings-wide') if kind=='mappings' else []):
        vid=version(x['reg'],x['version'],x['url']);cid=x['component_id'];assert cid in rows['components'],cid
        base=dict(component_id=cid,regulation_id='R'+rn(x['reg']),version_id=vid,clause=x['clause'],source_id=source(x['url'],x['version']),review='pending')
        if x.get('evidenceText'):
            put('regulation_clauses','map-c-'+key(vid,x['clause'],x['evidenceText']),version_id=vid,number=x['clause'],name=x['component_fa'],kind='mapping_evidence',body=x['evidenceText'],source_id=base['source_id'],review='pending')
        if kind=='mappings':put('regulation_component_mapping',x['id'],**base,level=str(x['level']),reason=x['reason_fa'],parameters=join(x['params']),changes=join(x['changes']),tests=join(x['tests']))
        else:put('impact_rules',x['id'],**base,name=x['component_fa']+' · '+x['parameter'],kind=join(x['changes']),parameter=x['parameter'],operator=x['operator'],category=join(x['category']),scope=x['tested_scope'],exceptions=join(x['prerequisites']),outcome=x['result'],reason=x['rationale_fa'],action=x['test_extent'],report='اعتبار گزارش پیشین با مقایسه پیکربندی و دامنه گواهینامه بررسی شود.',docs=join(x['documents']),inquiry='بررسی کارشناس و نظر مرجع صدور',checked=x['checked_on'])
for n,i in intro.items():
    sr=i.get('source',{});edition=sr.get('editionId')
    aid=key('R'+n,'scope');vid='v-'+key('R'+n,edition)
    if aid in rows['regulation_applicability'] and vid in rows['regulation_versions']:rows['regulation_applicability'][aid]['version_id']=vid
order=load(project/'domain/model.json')['tables']
seed={t:list(rows[t].values()) for t in order if rows[t]}
dump(project/'domain/seed.json',seed)
dump(project/'public/assets/reference.json',seed)
# Official-source extracts are searchable independently of expert-authored conclusions.
rag=[]
for x in get('texts','index-entries'):
    reg='R'+rn(x['reg']);v='v-'+key(reg,x['version']);txt=x.get('text','')
    if len(txt)<50:continue
    rag.append(dict(reg=reg,version_id=v,version=x['version'],clause=x['clause'],title=x['title'],body=txt[:850],url=x['source']))
for x in get('texts','knowledge')+get('mappings','knowledge-extra')+get('texts','test-gap')+get('texts','test-gap-notes'):
    reg='R'+rn(x['reg']);v='v-'+key(reg,x['version'])
    rag.append(dict(reg=reg,version_id=v,version=x['version'],clause=x['clause'],title=x['titleFa'],body=x['text'],url=x['source'],note='خلاصه فارسی مستند؛ در انتظار تأیید کارشناس'))
for n,entry in intro.items():
    sr=entry.get('source',{});cls=sr.get('scopeClauses',[])
    if sr.get('scopeSource') and sr.get('editionId') and cls:
        v='v-'+key('R'+n,sr['editionId'])
        rag.append(dict(reg='R'+n,version_id=v,version=sr['editionId'],clause=cls[0]['clause'],title='دامنه و هدف مقرره '+n,body=entry['summaryFa']+' '+(entry.get('scopeFa') or ''),url=sr['scopeSource'],note='معرفی مهندسی مستند؛ در انتظار تأیید کارشناس'))
dump(project/'domain/retrieval.json',rag)
parties=defaultdict(list)
for p in get('catalog','parties'):parties[rn(p['number'])].append(p)
for number,items in parties.items():dump(project/'public/markets'/f'{number}.json',items)
print({k:len(v) for k,v in seed.items()});print('Corpus',len(corpus),sum(e['sections'] for v in corpus.values() for e in v))

