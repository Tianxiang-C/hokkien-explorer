"""Import the CC0 iTaigi dataset, not the similarly named ND dictionaries."""
import argparse, csv, hashlib, json, re
from pathlib import Path
from urllib.request import urlopen, Request

REVISION = "b33c6a1fcc2d11a2962e76b6055d528d11677c3b"
NAME = "ChhoeTaigi_iTaigiHoataiTuichiautian.csv"
URL = f"https://raw.githubusercontent.com/ChhoeTaigi/ChhoeTaigiDatabase/{REVISION}/ChhoeTaigiDatabase/{NAME}"
SOURCE = "https://github.com/ChhoeTaigi/ChhoeTaigiDatabase"
MAX_BYTES = 20 * 1024 * 1024

def convert(raw):
    import io
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    required = {"DictWordID", "KipUnicode", "HanLoTaibunKip", "HoaBun"}
    if not required.issubset(reader.fieldnames or []):
        raise ValueError("Upstream schema changed; check headers before importing")
    rows, ids = [], set()
    for row in reader:
        original_id = row["DictWordID"] or ""
        if not re.fullmatch(r"[A-Za-z0-9._-]{1,80}", original_id):
            raise ValueError("Invalid source ID")
        key = "itaigi:" + original_id
        if key in ids:
            raise ValueError("Duplicate source ID: " + original_id)
        ids.add(key)
        han, roman, meaning = (row[k] or "" for k in ("HanLoTaibunKip", "KipUnicode", "HoaBun"))
        if not (han.strip() or roman.strip()) or not meaning.strip():
            continue
        rows.append({"id":key,"traditional":han,"roman":roman,"meaning":meaning,
                     "romanInput":row.get("KipInput") or "", "contributor":row.get("DataProvidedBy") or "",
                     "source":"itaigi-cc0","category":"未分级","dialect":"taiwan-taigi"})
    return {"schema":1,"source":"itaigi-cc0","license":"CC0-1.0","revision":REVISION,
            "sha256":hashlib.sha256(raw).hexdigest(),"url":SOURCE,"count":len(rows),"entries":rows}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--input", type=Path)
    p.add_argument("--output",type=Path,default=Path("public/data/itaigi.json"))
    args=p.parse_args()
    if args.input:
        raw=args.input.read_bytes()
    else:
        with urlopen(Request(URL,headers={"User-Agent":"hokkien-explorer-data-import"}),timeout=60) as r:
            raw=r.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES: raise ValueError("Input too large")
    data=convert(raw)
    if data["count"]<10000: raise ValueError("Unexpectedly small dataset; review before release")
    args.output.parent.mkdir(parents=True,exist_ok=True)
    temp=args.output.with_suffix(".tmp")
    temp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    temp.replace(args.output)
    ids_path=args.output.with_name("itaigi-ids.json")
    ids_path.write_text(json.dumps([w["id"] for w in data["entries"]],separators=(",",":")),encoding="utf-8")
    print("Imported",data["count"],"CC0 entries; source SHA256:",data["sha256"])
    if not args.input and args.output == Path("public/data/itaigi.json"):
        from import_reference import import_reference
        import_reference()
        from import_official import import_official
        import_official()

if __name__=="__main__": main()
