"""Synthetic-only tests. No book text or user data in repository."""
import unittest
import pathlib
import tempfile
import zipfile
import json
import subprocess
import sys
import importlib.util
import os

HERE=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("hs_private_extract",HERE/"source-extract.py")
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class PrivateExtractionTests(unittest.TestCase):
    def test_palmdoc_literal_and_dictionary_backref(self):
        self.assertEqual(mod.palmdoc(bytes([5])+b"hello"),b"hello")
        self.assertEqual(mod.palmdoc(bytes([2])+b"ab"+bytes([0x80,0x11])),b"ababa")
    def test_html_discards_scripts_and_keeps_paragraphs(self):
        p=mod.BookText()
        p.feed("<h1>Chapter One</h1><p>Alpha.</p><script>secret()</script><p>Beta.</p>")
        self.assertIn("Chapter One",p.text())
        self.assertIn("Alpha.\n",p.text())
        self.assertNotIn("secret()",p.text())
    def test_epub_extract_is_private_and_produces_no_copyrighted_stdout(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d)
            book=root/"sample.epub"
            output=root/"private.txt"
            text="A synthetic sentence used to test extracted content only. "*10
            with zipfile.ZipFile(book,"w") as z:
                z.writestr("OPS/chap.xhtml","<html><body><p>"+text+"</p></body></html>")
            r=subprocess.run([sys.executable,str(HERE/"source-extract.py"),str(book),str(output)],
                             capture_output=True,text=True,check=True)
            report=json.loads(r.stdout)
            self.assertEqual(report["status"],"PRIVATE_SOURCE_EXTRACTED")
            self.assertNotIn("synthetic sentence",r.stdout)
            self.assertTrue(output.exists())
            self.assertIn("synthetic sentence",output.read_text().lower())
            if os.name!="nt":
                self.assertEqual(output.stat().st_mode&0o077,0)

if __name__=="__main__":unittest.main()
