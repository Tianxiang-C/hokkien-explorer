import csv, io, unittest
from scripts.import_reference import FIELDS, convert

def fixture(rows):
    out=io.StringIO(newline="")
    writer=csv.DictWriter(out,fieldnames=FIELDS)
    writer.writeheader()
    for row in rows:
        writer.writerow({**dict.fromkeys(FIELDS,""),**row})
    return out.getvalue().encode("utf-8-sig")

class ReferenceTests(unittest.TestCase):
    def test_preserves_text_and_attribution(self):
        row={"DictWordID":"1","KipUnicode":"tsia̍h","LekuPoj":"a/b\n下一行","LekuHoabun":"原文／原文","PageNumber":"001"}
        data=convert(fixture([row]))
        self.assertEqual(data["license"],"CC-BY-SA-4.0")
        self.assertIn("高積煥",data["attribution"])
        self.assertEqual(data["entries"][0],{**dict.fromkeys(FIELDS,""),**row})
    def test_rejects_duplicates_or_bad_schema(self):
        with self.assertRaises(ValueError): convert(fixture([{"DictWordID":"1"},{"DictWordID":"1"}]))
        with self.assertRaises(ValueError): convert(b"bad\n1\n")
