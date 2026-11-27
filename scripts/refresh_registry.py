"""Read the live UNTC road traffic index, without a fixed last regulation number.

Usage: python refresh_registry.py --output registry-current.json [--cache-dir dir]
Writes a new normalized source snapshot. Reconcile changes against expert-reviewed records
using a versioned import. The entry date is the original date under the Agreement.
"""
import argparse,datetime,json,re,time
from urllib.parse import urljoin,parse_qs,urlparse
from urllib.request import Request,urlopen
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from lxml import html
INDEX='https://treaties.un.org/Pages/Treaties.aspx?id=11&lang=_en&subid=B'
def fetch(url,file=None):
 if file and file.exists():return file.read_bytes()
 for attempt in range(3):
  try:
   with urlopen(Request(url,headers={'Accept-Language':'en'}),timeout=35) as resp:b=resp.read()
   if len(b)<5000:raise ValueError('Incomplete UNTC response')
   if file:file.write_bytes(b)
   return b
  except Exception:
   if attempt==2:raise
   time.sleep(1+attempt)
def compact(s):return ' '.join(s.split())
def parse(n,url,content):
 page=html.fromstring(content)
 tt=page.xpath('//div[substring(@id,string-length(@id)-8)="_tcTreaty"]')
 if not tt:raise ValueError(f"Missing treaty title for {n}")
 x=compact(tt[0].text_content())
 m=re.search(r'(?:United Nations\s+)?Regulations? No\.\s*([\dH -]+)\.\s*(.+)$',x,re.I)
 if not m or m[1].replace(' ','').replace('13H','13-H')!=n:raise ValueError(f"Title / number mismatch for {n}: {x}")
 e=page.xpath("//*[contains(@id,'rptEIF_ctl00_tcText')]")
 dt=None
 if e:
  d=re.search(r'\d{1,2} [A-Za-z]+ \d{4}',compact(e[0].text_content()))
  if d:dt=datetime.datetime.strptime(d[0],'%d %B %Y').date().isoformat()
 if not dt and 'not yet in force' not in compact(page.text_content()).lower():raise ValueError(f'Unrecognized entry status for {n}')
 sd=re.search(r'STATUS AS AT\s*:\s*(\d{2}-\d{2}-\d{4})',compact(page.text_content()),re.I)
 return dict(number=n,en=m[2],entry_date=dt,source=url,source_as_at=datetime.datetime.strptime(sd[1],'%d-%m-%Y').date().isoformat() if sd else None,legal_status='entered_into_force' if dt else 'draft_not_in_force')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path,required=True);ap.add_argument('--cache-dir',type=Path);ap.add_argument('--index-file',type=Path);args=ap.parse_args()
 if args.cache_dir:args.cache_dir.mkdir(parents=True,exist_ok=True)
 index=html.fromstring(fetch(INDEX,args.index_file))
 links={}
 for a in index.xpath('//a[@href]'):
  url=urljoin(INDEX,a.get('href'));key=parse_qs(urlparse(url).query).get('mtdsg_no',[''])[0]
  m=re.fullmatch(r'XI-B-16-(\d+[A-Z]?)',key,re.I)
  if m:links[m[1].replace('13H','13-H')]=url
 if '0' not in links or '13-H' not in links:raise ValueError('Incomplete UNTC index')
 def retrieve(it):
  n,url=it;return parse(n,url,fetch(url,args.cache_dir/(n+'.html') if args.cache_dir else None))
 with ThreadPoolExecutor(6) as exe:rows=list(exe.map(retrieve,links.items()))
 temp=args.output.with_suffix('.tmp');temp.write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n');temp.replace(args.output)
 print(f"Parsed {len(rows)} unique official treaty records.")
if __name__=='__main__':main()
