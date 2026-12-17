import csv,collections,urllib.parse
from pathlib import Path
base=Path(__file__).parent
rows=list(csv.reader((base/'results.csv').open()))[1:]
assert len(rows)==520
def host(url):return urllib.parse.urlsplit(url).hostname.removeprefix('www.')
print(collections.Counter(host(r[4]) for r in rows).most_common(10))
print(collections.Counter(x for r in rows for x in r[-1].split(' / ')))
with (base/'markets.csv').open('w') as f:
 w=csv.writer(f)
 w.writerow(['Region','City','First broad result','First pricing result','Repeated domains','Snippet signals','Research priority'])
 for c in dict.fromkeys(r[1] for r in rows):
  batch=[r for r in rows if r[1]==c]
  a,b=[{host(r[4]) for r in group} for group in (batch[:5],batch[5:])]
  signals=collections.Counter(x for r in batch for x in r[-1].split(' / ') if x)
  w.writerow([batch[0][0],c,host(batch[0][4]),host(batch[5][4]),' / '.join(sorted(a&b)),' | '.join(f'{k} {v}' for k,v in signals.most_common()),'Check repeated sites' if a&b else 'Broaden query'])
