import io, unittest, zipfile
from xml.sax.saxutils import escape
from scripts.import_official import convert, HEADERS, NS

def fixture(tables):
    data='<office:document-content '+ ' '.join('xmlns:'+k+'="'+v+'"' for k,v in NS.items())+'><office:body><office:spreadsheet>'
    for name,rows in tables.items():
        data+='<table:table table:name="'+name+'">'
        for row in [HEADERS[name],*rows]:
            data+='<table:table-row>'+''.join('<table:table-cell><text:p>'+escape(v)+'</text:p></table:table-cell>' for v in row)+'</table:table-row>'
        data+='</table:table>'
    data+='</office:spreadsheet></office:body></office:document-content>'
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:z.writestr('content.xml',data)
    return out.getvalue()

class OfficialTests(unittest.TestCase):
    def rows(self):
        return {"詞目":[["1","主詞目","原字","tsia̍h","分類","1(1)"]],"義項":[["1","9","動詞","原釋義  保留"],["1","10","名詞","第二義"]],"例句":[["1","10","1","原例句","Tâi-lô","原譯文","1-10-1"]]}
    def test_exact_original_fields_and_id_join(self):
        data=convert(fixture(self.rows()))
        self.assertEqual(data["counts"],{"詞目":1,"義項":2,"例句":1})
        self.assertEqual(data["entries"][0]["senses"][0]["sense"]["解說"],"原釋義  保留")
        self.assertEqual(data["entries"][0]["senses"][0]["examples"],[])
        self.assertEqual(data["entries"][0]["senses"][1]["examples"][0]["華語"],"原譯文")
    def test_wrong_relation_rejected(self):
        rows=self.rows();rows["例句"][0][1]="99"
        with self.assertRaises(ValueError):convert(fixture(rows))
    def test_duplicate_example_rejected(self):
        rows=self.rows();rows["例句"]*=2
        with self.assertRaises(ValueError):convert(fixture(rows))
