import unittest
from scripts.import_dictionary import convert

class ImportTests(unittest.TestCase):
    def test_preserve_strings_and_metadata(self):
        r=convert('DictWordID,KipUnicode,HanLoTaibunKip,HoaBun,KipInput,DataProvidedBy\n1,tshì,試,測試,tshi3,fixture\n'.encode())
        self.assertEqual(r['count'],1)
        self.assertEqual(r['entries'][0]['roman'],'tshì')
        self.assertEqual(r['entries'][0]['id'],'itaigi:1')
        self.assertEqual(r['license'],'CC0-1.0')
    def test_reject_missing_headers(self):
        with self.assertRaises(ValueError): convert(b'bad\n1\n')
    def test_duplicate(self):
        with self.assertRaises(ValueError): convert(b'DictWordID,KipUnicode,HanLoTaibunKip,HoaBun\n1,a,a,a\n1,b,b,b\n')
