#!/usr/bin/env python3
"""Inspect SSG HTML after npm run build. Does not make network requests."""
from html.parser import HTMLParser
import re,json,collections,os,sys,xml.etree.ElementTree as ET
from urllib.parse import urlsplit,unquote
from pathlib import Path
path=Path(__file__).resolve().parent.parent
root=path/'.next/server/app'
routes=[(urlsplit(el.text).path or '/') for el in ET.parse(root/'sitemap.xml.body').findall('.//{*}loc')]
origin='https://nihongo-doctor.com'
issues=collections.defaultdict(list)
meta={}
links={}
anchors={}
frag=[]
tel=set()
count=collections.Counter()
class Reader(HTMLParser):
 def __init__(self,url):
  super().__init__()
  self.url=url
  self.a=set()
  self.ids=set()
  self.title=''
  self.h1=''
  self.active=''
  self.tags={}
  self.ld=False
  self.lists=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:
   if a['id'] in self.ids: issues['duplicate_id'].append((self.url,a['id']))
   self.ids.add(a['id'])
  if tag in ['title','h1']:
   if getattr(self,tag): issues['duplicate_'+tag].append(self.url)
   self.active=tag
  if tag=='script' and a.get('type')=='application/ld+json':self.ld=True
  if tag=='meta' and a.get('name',a.get('property')):self.tags[a.get('name',a.get('property'))]=a.get('content')
  if tag=='link' and a.get('rel')=='canonical':self.tags['canonical']=a.get('href')
  if tag=='img' and 'alt' not in a:issues['alt'].append((self.url,a.get('src')))
  if tag=='a':
   h=a.get('href') or ''
   if h.startswith('tel:'):
    tel.add(h)
    count['tel']+=1
    if not re.fullmatch(r'tel:(?:\+[0-9]{8,15}|(?:1[578]|[0-9]{3,15}))',h):issues['tel'].append((self.url,h))
   elif h.startswith('/') or h.startswith('#') or h.startswith(origin):
    u=urlsplit(h)
    dest=u.path or self.url
    self.a.add(dest);count['internal_links']+=1
    if u.fragment:frag.append((self.url,dest,unquote(u.fragment)))
   elif not h or not h.startswith(('https://','http://','mailto:')):issues['href'].append((self.url,h))
 def handle_data(self,v):
  if self.active: setattr(self,self.active,getattr(self,self.active)+v)
  if self.ld:
   try:
    o=json.loads(v)
    count['jsonld']+=1
    if o.get('@type')=='ItemList': self.lists+=[urlsplit(item['url']).path for item in o['itemListElement'] if 'url' in item]
   except Exception as e:issues['jsonld'].append((self.url,str(e)))
 def handle_endtag(self,tag):
  if tag==self.active:self.active=''
  if tag=='script':self.ld=False
for r in routes:
 p=root/((r[1:] or 'index')+'.html')
 if not p.exists():issues['missing'].append(r);continue
 reader=Reader(r);reader.feed(p.read_text())
 t=reader.tags
 if not reader.h1.strip():issues['no_h1'].append(r)
 if not reader.title.strip():issues['no_title'].append(r)
 if not t.get('description'):issues['no_desc'].append(r)
 if t.get('canonical','').rstrip('/')!=origin+r.rstrip('/'):issues['canonical'].append((r,t.get('canonical')))
 if t.get('og:url','').rstrip('/')!=origin+r.rstrip('/'):issues['og_url'].append((r,t.get('og:url')))
 if 'noindex' in (t.get('robots') or ''):issues['noindex'].append(r)
 if not t.get('og:image'):issues['missing_og_image'].append(r)
 if r!='/' and t.get('twitter:title')==meta.get('/',{}).get('title'):issues['twitter_home'].append(r)
 for link in reader.a:
  if link not in routes and not (path/'public'/link.lstrip('/')).exists():issues['internal_link'].append((r,link))
 for link in reader.lists:
  if link not in reader.a:issues['no_list_link'].append((r,link))
 meta[r]=dict(title=reader.title.strip(),h1=reader.h1.strip(),description=t.get('description'),bytes=p.stat().st_size,links=len(reader.a))
 links[r]=sorted(reader.a);anchors[r]=reader.ids
for r,d,f in frag:
 if f not in anchors.get(d,set()):issues['fragment'].append((r,d,f))
for key in ['title','description']:
 freq=collections.defaultdict(list)
 for k,d in meta.items():freq[d[key]].append(k)
 for value,rs in freq.items():
  if len(rs)>1:issues['same_'+key].append((value,rs))
dist={'/':0};queue=['/']
while queue:
 u=queue.pop(0)
 for v in links.get(u,[]):
  if v not in dist:dist[v]=dist[u]+1;queue.append(v)
for u in routes:
 if u not in dist:issues['unreachable'].append(u)
count.update({'pages':len(meta),'sitemap':len(routes),'unique_routes':len(set(routes)),'unique_tel':len(tel),'reachable':sum(u in dist for u in routes),'max_depth':max(dist.values()),'anchors':len(frag)})
print(dict(count))
for k,v in issues.items():print(k,len(v),str(v[:2])[:245])
print('heaviest',sorted([(meta[u]['bytes'],u) for u in meta], reverse=True)[:4])
if len(set(routes)) != len(routes): raise SystemExit("Duplicate sitemap URLs")
if issues: raise SystemExit("Please review the HTML issues above")
