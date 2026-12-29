from pathlib import Path
import json
evidence=Path(__file__).parent
def parse(source):
 return {r["tag"]: r for line in (evidence/source).read_text().splitlines() if line.startswith("{") for r in [json.loads(line)]}
before=parse("probe-original.log")
after=parse("probe-fixed.log")
assert before.keys()==after.keys()
for tag in before:
 b,a=before[tag],after[tag]
 if tag=="outside":
  assert (b['visible'],a['visible'])==(1,0)
  print(f"{tag:15} visible nodes: 1 -> 0")
  continue
 assert a['text']==b['text']
 assert a['viewport']==b['viewport']
 assert a['fits']
 assert (evidence/f"after-{tag}.png").stat().st_size > 1000
 if tag in ['corner','right','bottom','zoom','narrow','touch','bottom-left','top-right']:
  assert not b['fits']
 if tag in ['center','left','top','back']:
  assert b['box']==a['box']
  if tag!="back": assert (evidence/f"before-{tag}.png").read_bytes()==(evidence/f"after-{tag}.png").read_bytes()
 print(f"{tag:15} full readout: {b['fits']} -> {a['fits']}")
print("12 paired browser screenshots + leave check passed")
