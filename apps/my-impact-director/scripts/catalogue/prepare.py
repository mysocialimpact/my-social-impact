"""Prepare evidence-backed JSONL from downloaded B Lab, UK map and gazetteer files.
Run inside a private input directory. No source workbooks or research in Git.
"""
import csv, json, zipfile, io, re, unicodedata, sys, math
from collections import defaultdict,Counter
from urllib.parse import urlsplit,unquote
from xml.etree import ElementTree as ET
from datetime import date
from pathlib import Path

def clean(x):
    return re.sub('[^a-z0-9]', '',unicodedata.normalize('NFKD',x.lower()).encode('ascii','ignore').decode())
def key(s):
    p=urlsplit(s)
    if p.hostname not in ('www.bcorporation.net','bcorporation.net'): return ''
    v=unquote(p.path).strip('/').split('/')[-1].lower()
    return v if re.fullmatch('[a-z0-9-]+',v) else ''
def url(x):
    if 'bcorpmonth.com' in x:return ''
    if not x or ' ' in x or '@' in x:return ''
    v='https://'+re.sub('^https?://','',x,flags=re.I)
    try:
        return v if re.fullmatch('[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}',urlsplit(v).hostname or '') else ''
    except ValueError:return ''
def area(x):
    return clean(re.sub('^London Borough of |^City of |^Royal Borough of | (District|Province|Region|County)$','',x,flags=re.I))
def read(name):
    with open(name,encoding='utf-8-sig') as f:
        yield from csv.DictReader(f)
def placemarks():
    f=Path('uk.kmz')
    if f.exists():
        with zipfile.ZipFile(f) as z:
            if z.getinfo('doc.kml').file_size>32000000:raise ValueError("Oversized KML")
            data=z.read('doc.kml')
    else:data=Path('uk.kml').read_bytes()
    if b'<!DOCTYPE' in data.upper():raise ValueError('Only simple KML supported')
    for x in ET.fromstring(data).findall('.//{*}Placemark'):
        d={v.get('name'):v.findtext('{*}value','') for v in x.findall('.//{*}Data')}
        d['name']=x.findtext('{*}name','')
        # Count pin availability, never retain pin coordinates or street addresses.
        d['located']=bool(x.findtext('.//{*}coordinates') or re.fullmatch('-?[0-9.]+,-?[0-9.]+',d.get('Map search text','')))
        yield d

stamp=sys.argv[1]
date.fromisoformat(stamp)
uk='United Kingdom'
stage={}
for a in list(csv.reader(open('Organisations.csv',encoding='utf-8-sig')))[1:]:
    if not any(a): continue
    a+=['']*23
    k=key(a[8])
    if not k or k in stage:raise ValueError('Check profile '+a[8])
    stage[k]=a
# A verified B Lab redirect in identity (same name, domain and original certification month).
aliases={"forden-ltd-trading-as-prla-toothpaste-tabs":"parla-oral-care"}
for old,new in aliases.items():
    if old in stage and new not in stage:stage[new]=stage.pop(old)
pins=defaultdict(list)
for p in placemarks():pins[key(p.get('B Corp profile',''))].append(p)
raw=defaultdict(list)
for f in ['v1.csv','v2.csv']:
    for r in read(f):
        k=key(r['b_corp_profile'])
        if k:raw[k].append(r)
if len(raw)<1000:raise ValueError('Check B Lab exports')
countries={}
af=set()
for line in open('countryInfo.txt'):
    if line.startswith('#'):continue
    t=line.split('\t')
    countries[t[4]]=t[0]
    if t[8]=='AF':af.add(t[4])
countries.update({'Netherlands The':'NL','Tanzania':'TZ','Ivory Coast':'CI'})
af.update({'Tanzania','Ivory Coast','Cote D Ivoire'})
areas={}
centres={}
for f in json.load(open('adm.json'))['features']:
    p=f['properties']
    iso=p['iso_a2']
    if p.get('name') and p.get('longitude') and p.get('latitude'):
        areas[iso,area(p['name'])]=(p['latitude'],p['longitude'],p['name'])
for f in json.load(open('countries.geojson'))['features']:
    from shapely.geometry import shape
    point=shape(f['geometry']).representative_point()
    centres[f['properties']['ISO3166-1-Alpha-2']]=(point.y,point.x)
names=defaultdict(list)
admin={}
for file in ['admin1CodesASCII.txt','admin2Codes.txt']:
    for line in open(file):
        t=line.split('\t')
        admin[t[0]]=area(t[1])
with zipfile.ZipFile('cities500.zip') as z:
    for t in csv.reader(io.TextIOWrapper(z.open('cities500.txt'),encoding='utf8'),delimiter='\t',quoting=csv.QUOTE_NONE):
        iso=t[8]
        if iso not in {'GB','NL','FR'}|{countries.get(x)for x in af}:continue
        if t[7] in ('PPLX','PPLH','PPLQ','PPLW'): continue
        names[iso,clean(t[1])].append((int(t[14]),float(t[4]),float(t[5]),t[1],t[0],admin.get(iso+'.'+t[10]),admin.get(iso+'.'+t[10]+'.'+t[11])))
def locate(iso,town,state):
    def at(lat,lon,precision,place,source):
        return dict(latitude=str(round(lat,4)),longitude=str(round(lon,4)),precision=precision,place=place,geoSource=source)
    candidates=names.get((iso,clean(town)),[])
    a=area(state)
    exact=[p for p in candidates if a and a in p[5:]]
    if exact:candidates=exact
    region=areas.get((iso,a))
    if region and not exact:candidates=[v for v in candidates if math.hypot(region[0]-v[1],region[1]-v[2])<(.78 if iso=='GB' else 4)]
    if len(candidates)==1 or (candidates and max(candidates)[0]>500000 and clean(town) in ('london','nairobi','kampala','paris')):
        _,lat,lon,name,ident,*_=max(candidates)
        return at(lat,lon,'Town',name,'https://www.geonames.org/'+ident+'/')
    source='https://www.naturalearthdata.com/downloads/10m-cultural-vectors/'
    if region:return at(*region[:2],'Area',region[2],source)
    if iso in centres:return at(*centres[iso],'Country',next((n for n,c in countries.items()if c==iso),iso),source)
    return {}
regionVotes=defaultdict(Counter)
for a in stage.values():
    if a[3] and a[2] and a[2]!=uk:regionVotes[area(a[2])][a[3]]+=1
def regionOf(state):
    hits=regionVotes[area(state)]
    return next(iter(hits)) if len(hits)==1 else ''
out=[]
for k in sorted(set(stage)|set(raw)):
    a=stage.get(k,['']*23)
    series=sorted(raw.get(k,[]),key=lambda row:row['date_certified'])
    latest=series[-1] if series else {}
    # V2 lacks city/state. Carry earlier data only when the country agrees.
    country=latest.get('country') or a[1]
    active=latest.get('current_status')=='certified'
    if not k:continue
    if k not in stage and country not in af|{uk}:continue
    earlier=next((r for r in reversed(series) if r.get('country')==country and r.get('city')), {})
    pin=next(iter(pins.get(k,[])),{})
    state=(earlier.get('state') or (a[2].split(',')[0] if a[1]==country else '') or (pin.get('HQ area (directory)') if country==uk else '') or '').strip()
    town=(earlier.get('city') or (a[15] if country==a[1] else '')).strip()
    if town.lower() in ['n/a','na','-','unknown','none','united kingdom']:town=''
    geo=locate(countries.get(country),town,state)
    scores=[(r['date_certified'],str(float(r['overall_score'])))for r in series if r.get('overall_score')]
    ops=latest.get('other_countries_of_operation','').split(';')
    africaCountries=connection=''
    if country==uk:
        flags={x.strip()for x in a[4].split(',')if x.strip()}|set(ops)&af
        if flags:
            africaCountries=', '.join(sorted(flags))
            connection=a[18] if a[4] and a[18] else 'African operations listed by B Lab. Specific activities need verification.'
    elif country in af and uk in ops:
        africaCountries=country
        connection='UK operations listed by B Lab. Specific activities need verification.'
    d=dict(name=latest.get('company_name') or a[0],country=country,region=(a[3] or regionOf(state)) if country==uk else '',town=town,headquarters=state,county=a[14] if country==uk else '',
        website=url(latest.get('website','')) or url(a[7]) or url(pin.get('Website','')),linkedin=url(a[13]),
        directory='https://www.bcorporation.net/en-us/find-a-b-corp/company/'+k+'/',industry=latest.get('industry') or a[10] or pin.get('Industry',''),
        sector=latest.get('sector') or a[11],operations=', '.join(x for x in ops if x),size=latest.get('size','').strip(),
        certification='Certified' if active else 'Former' if latest.get('current_status')=='de-certified' else 'Uncertain',
        certifiedSince=latest.get('date_first_certified',''),checked=stamp,africaCountries=africaCountries,connection=connection,
        labId=latest.get('company_id',''),catalogue='Staged' if k in stage else 'UK map' if pin else 'B Lab data',
        stagedKey=a[20],mapCount=str(len(pins[k])) if pin else '',mapSource='https://www.google.com/maps/d/viewer?mid=1-Y5-YdN4AhX9Q6p8URqyW7x1oYfBjNs' if pin else '',
        labSource='https://analytics.bcorporation.net/public/dashboard/3c8f7399-16f5-4cc3-a86c-1f2f09159be8',**geo)
    if scores:
        d['score']=scores[-1][1]
        d['scoreDate']=scores[-1][0]
        d['previousScores']=', '.join(day+' · '+s for day,s in scores[:-1])
    stagedFields=[v for v in ['region','county','linkedin','stagedKey'] if d.get(v)]
    if a[4] and connection:stagedFields.append('connection')
    if a[7] and not url(latest.get('website','')):stagedFields.append('website')
    if a[15] and not earlier.get('city'):stagedFields.append('town')
    if not latest:stagedFields+=['name','headquarters','industry','country','sector','directory']
    if stagedFields:d['stagedFields']=', '.join(stagedFields)
    if d.get('mapCount'):d['mapArea']=pin.get('HQ area (directory)','')
    out.append({field:v.strip() for field,v in d.items()if v and v.strip()})
with open('prepared.jsonl','w') as f:
    for d in out:f.write(json.dumps(d,ensure_ascii=False)+'\n')
with open('unmatched-map.csv','w') as f:
    w=csv.writer(f);w.writerow(['Name','B Lab profile','Reason'])
    imported={key(d['directory']) for d in out}
    for k,places in pins.items():
        if not k or k not in imported:
            for x in places:w.writerow([x['name'],k,'Missing identity' if not k else 'Check country and status'])
print('Map pins',sum(map(len,pins.values())),'including',sum(p['located'] for ps in pins.values() for p in ps),'with location hints.')
for field in ('catalogue','certification','country','precision','region'):print(field,Counter(d.get(field)for d in out).most_common(14))
