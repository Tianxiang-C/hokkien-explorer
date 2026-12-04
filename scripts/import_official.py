"""Extract the three original relational tables from a pinned official ODS snapshot.

No translation, text normalization, reordering within a source table, or generated
definitions. IDs are original display values. Preserve the ODS source hash.
"""
import argparse, hashlib, io, json, re, zipfile
from collections import defaultdict
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

REVISION="51f8425a76c33c3ed16049c8318bb01cda2b47e9"
SNAPSHOT="20261019-0109"
SHA256="0dd818433182c82962b23145f56aa411292e6731c33fa811db88209ae4502153"
MIRROR=f"https://raw.githubusercontent.com/ChhoeTaigi/KipSutianDataMirror/{REVISION}/public/{SNAPSHOT}/tangloo/KipSutianData.ods"
ORIGINAL="https://sutian.moe.edu.tw/media/senn/ods/kautian.ods"
LIMIT=25*1024*1024
NS={"table":"urn:oasis:names:tc:opendocument:xmlns:table:1.0","text":"urn:oasis:names:tc:opendocument:xmlns:text:1.0","office":"urn:oasis:names:tc:opendocument:xmlns:office:1.0"}
def tag(ns,name): return "{"+NS[ns]+"}"+name
HEADERS={
 "詞目":("詞目id","詞目類型","漢字","羅馬字","分類","羅馬字音檔檔名"),
 "義項":("詞目id","義項id","詞性","解說"),
 "例句":("詞目id","義項id","例句順序","漢字","羅馬字","華語","音檔檔名"),
}
def inline(node):
    parts=[node.text or ""]
    for child in node:
        if child.tag==tag("text","s"):
            n=int(child.get(tag("text","c"),"1"))
            if not 1<=n<=100000: raise ValueError("Invalid ODS space repeat")
            parts.append(" "*n)
        elif child.tag==tag("text","tab"): parts.append("\t")
        elif child.tag==tag("text","line-break"): parts.append("\n")
        else: parts.append(inline(child))
        parts.append(child.tail or "")
    return "".join(parts)
def cell_text(cell):
    if cell.get(tag("table","formula")): raise ValueError("Unexpected formula in official source")
    paragraphs=cell.findall("text:p",NS)
    if paragraphs: return "\n".join(inline(p) for p in paragraphs)
    return cell.get(tag("office","string-value"),cell.get(tag("office","value"),""))
def table_rows(table):
    result=[]
    for row in table.findall(".//table:table-row",NS):
        values=[]
        for cell in row:
            if cell.tag not in (tag("table","table-cell"),tag("table","covered-table-cell")): continue
            value=cell_text(cell)
            repeat=int(cell.get(tag("table","number-columns-repeated"),"1"))
            if repeat<1 or (value and repeat>100): raise ValueError("Unexpected repeated cell")
            if len(values)+repeat>100:
                if value: raise ValueError("Unexpected data beyond column bound")
                values.extend([""]*max(0,100-len(values)))
            else: values.extend([value]*repeat)
        while values and values[-1]=="": values.pop()
        if not values: continue
        repeat=int(row.get(tag("table","number-rows-repeated"),"1"))
        if repeat!=1: raise ValueError("Unexpected repeated nonempty row")
        result.append(values)
        if len(result)>200000: raise ValueError("Too many ODS rows")
    return result
def read_tables(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        info=archive.getinfo("content.xml")
        if info.file_size>160*1024*1024: raise ValueError("ODS XML too large")
        content=archive.read(info)
    if b"<!DOCTYPE" in content or b"<!ENTITY" in content: raise ValueError("Unsafe ODS XML")
    root=ET.fromstring(content)
    tables={}
    for table in root.findall(".//office:spreadsheet/table:table",NS):
        name=table.get(tag("table","name"))
        if name not in HEADERS: continue
        if name in tables: raise ValueError("Duplicate sheet "+name)
        rows=table_rows(table)
        if not rows or tuple(rows[0])!=HEADERS[name]:
            raise ValueError("Unexpected official schema for "+name+": "+repr(rows[0] if rows else []))
        headers=HEADERS[name]
        if any(len(row)>len(headers) for row in rows[1:]): raise ValueError("Extra columns: "+name)
        tables[name]=[dict(zip(headers,row+[""]*(len(headers)-len(row)))) for row in rows[1:]]
    if set(tables)!=set(HEADERS): raise ValueError("Missing official sheets: "+repr(list(tables)))
    return tables
def convert(raw):
    tables=read_tables(raw)
    words={}
    senses={}
    def valid_id(value): return bool(re.fullmatch(r"[0-9]{1,12}",value))
    for row in tables["詞目"]:
        key=row["詞目id"]
        if not valid_id(key) or key in words: raise ValueError("Invalid or duplicate word ID")
        words[key]={"word":row,"senses":[]}
    for row in tables["義項"]:
        key=row["義項id"]; word_id=row["詞目id"]
        if not valid_id(key) or key in senses or word_id not in words: raise ValueError("Invalid sense relation")
        sense={"sense":row,"examples":[]}
        senses[key]=sense
        words[word_id]["senses"].append(sense)
    seen=set()
    for row in tables["例句"]:
        key=(row["詞目id"],row["義項id"],row["例句順序"])
        sense=senses.get(key[1])
        if key in seen or not valid_id(key[2]) or sense is None or sense["sense"]["詞目id"]!=key[0]:
            raise ValueError("Invalid example relation "+repr(key))
        seen.add(key)
        sense["examples"].append(row)
    return {"schema":1,"source":"moe-official-nd","title":"教育部《臺灣台語常用詞辭典》","license":"CC-BY-ND-3.0-TW","licenseUrl":"https://creativecommons.org/licenses/by-nd/3.0/tw/","copyrightUrl":"https://sutian.moe.edu.tw/zh-hant/piantsip/pankhuan-singbing/","sourceUrl":"https://sutian.moe.edu.tw/zh-hant/siongkuantsuguan/","snapshot":SNAPSHOT,"mirrorRevision":REVISION,"sha256":hashlib.sha256(raw).hexdigest(),"changes":"ODS to JSON; original cells of 詞目, 義項, 例句 retained; relations joined by original IDs. No text adaptations.","counts":{name:len(rows) for name,rows in tables.items()},"entries":list(words.values())}
def import_official(output=Path("public/data/official-dictionary.json"),local=None):
    if local is not None:
        raw=local.read_bytes()
    else:
        with urlopen(Request(ORIGINAL,headers={"User-Agent":"hokkien-explorer-official-import"}),timeout=90) as response:
            raw=response.read(LIMIT+1)
    if len(raw)>LIMIT: raise ValueError("Official ODS exceeds download limit")
    actual=hashlib.sha256(raw).hexdigest()
    if actual!=SHA256: raise ValueError("Official ODS pinned SHA256 mismatch; downloaded SHA256: "+actual)
    data=convert(raw)
    if not (10000<=data["counts"]["詞目"]<=30000 and data["counts"]["義項"]>=10000 and data["counts"]["例句"]>=10000):
        raise ValueError("Unexpected official dictionary counts: "+repr(data["counts"]))
    payload=json.dumps(data,ensure_ascii=False,separators=(",",":")).encode()
    if len(payload)>LIMIT: raise ValueError("Official JSON exceeds static asset limit")
    output.parent.mkdir(parents=True,exist_ok=True)
    temp=output.with_suffix(".tmp");temp.write_bytes(payload);temp.replace(output)
    print("Official ODS verified; original tables:",data["counts"],"JSON bytes:",len(payload),"SHA256:",data["sha256"])

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--input",type=Path);args=p.parse_args()
    import_official(local=args.input)
