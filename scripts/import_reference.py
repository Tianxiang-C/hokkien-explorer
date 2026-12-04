"""Import a separately licensed historical textbook without rewriting its text."""
import csv, hashlib, io, json, re
from pathlib import Path
from urllib.request import Request, urlopen

REVISION = "b33c6a1fcc2d11a2962e76b6055d528d11677c3b"
NAME = "ChhoeTaigi_TaioanPehoeKichhooGiku.csv"
SOURCE = f"https://github.com/ChhoeTaigi/ChhoeTaigiDatabase/blob/{REVISION}/ChhoeTaigiDatabase/{NAME}"
URL = f"https://raw.githubusercontent.com/ChhoeTaigi/ChhoeTaigiDatabase/{REVISION}/ChhoeTaigiDatabase/{NAME}"
BLOB_SHA = "3f2fd79dc89bf053640ca927e8d50410ea6ade05"
FIELDS = ("DictWordID","PojUnicode","PojUnicodeOthers","PojInput","PojInputOthers","KipUnicode","KipUnicodeOthers","KipInput","KipInputOthers","HoaBun","EngBun","KaisoehEngbun","NounClassifier","LesuPoj","Opposite","LekuPoj","LekuEngbun","LekuHoabun","Confer","PageNumber")
ATTRIBUTION = "原作者：Ko Chek-hoàn（高積煥）、Tân Pang-tìn（陳邦鎮）；數位化kap編修：Lîm Bûn-cheng、Tēⁿ Tì-têng、Tân Kim-hoa、Chiúⁿ Ji̍t-êng；ChhoeTaigiDatabase。"

def convert(raw):
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    if tuple(reader.fieldnames or ()) != FIELDS:
        raise ValueError("Historical reference schema changed")
    rows, ids = [], set()
    for row in reader:
        if set(row) != set(FIELDS) or any(not isinstance(v, str) for v in row.values()):
            raise ValueError("Invalid reference row")
        key = row["DictWordID"]
        if not re.fullmatch(r"[A-Za-z0-9._-]{1,80}", key) or key in ids:
            raise ValueError("Invalid or duplicate reference ID")
        ids.add(key)
        rows.append(row)
    return {"schema":1,"source":"basic-vocabulary-1956","title":"台灣白話基礎語句","year":1956,"license":"CC-BY-SA-4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0/","attribution":ATTRIBUTION,"revision":REVISION,"url":SOURCE,"sha256":hashlib.sha256(raw).hexdigest(),"changes":"CSV to JSON; original field names and text unchanged; separate search aliases.","count":len(rows),"entries":rows}

def import_reference(output=Path("public/data/basic-vocabulary-1956.json")):
    limit=12*1024*1024
    with urlopen(Request(URL,headers={"User-Agent":"hokkien-explorer-reference-import"}),timeout=60) as response:
        raw=response.read(limit+1)
    if len(raw)>limit or hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()!=BLOB_SHA:
        raise ValueError("Historical reference pinned Git blob mismatch or too large")
    data=convert(raw)
    if not 5000<=data["count"]<=6000:
        raise ValueError("Unexpected reference count")
    output.parent.mkdir(parents=True,exist_ok=True)
    temp=output.with_suffix(".tmp")
    temp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    temp.replace(output)
    print("Imported",data["count"],"CC BY-SA historical reference entries; SHA256:",data["sha256"])

if __name__=="__main__":
    import_reference()
