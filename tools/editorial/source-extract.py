#!/usr/bin/env python3
"""Extract an authorized MOBI/EPUB book to a PRIVATE local text file.
Never prints excerpts or persists book text in the public repository."""
import sys
import pathlib
import struct
import zipfile
import re
import json
from html.parser import HTMLParser
import xml.etree.ElementTree as ET

class BookText(HTMLParser):
    BREAK={"p","div","br","li","h1","h2","h3","h4","h5","h6","blockquote","section","article"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]
        self.skip=0
    def handle_starttag(self,tag,attrs):
        if tag in {"script","style","nav"}:self.skip+=1
        if tag in self.BREAK:self.parts.append("\n")
    def handle_endtag(self,tag):
        if tag in {"script","style","nav"} and self.skip:self.skip-=1
        if tag in self.BREAK:self.parts.append("\n")
    def handle_data(self,data):
        if not self.skip:self.parts.append(data)
    def text(self):
        out="".join(self.parts).replace("\u00a0"," ")
        out=re.sub(r"[ \t]+"," ",out)
        return re.sub(r"\n\s*\n\s*\n+","\n\n",out).strip()

def palmdoc(data,max_size=4096):
    out=bytearray()
    i=0
    while i<len(data) and len(out)<max_size:
        a=data[i]
        i+=1
        if a==0:out.append(0)
        elif a<9:
            out.extend(data[i:i+a])
            i+=a
        elif a<128:out.append(a)
        elif a<192:
            if i>=len(data):break
            x=(a<<8)|data[i]
            i+=1
            distance=(x>>3)&2047
            n=(x&7)+3
            if not distance or distance>len(out):
                if len(out)>=max_size:break
                raise ValueError("Invalid PalmDOC backreference")
            for _ in range(n):out.append(out[-distance])
        else:out.extend([32,a^128])
    return bytes(out[:max_size])

def mobi(source):
    data=source.read_bytes()
    if len(data)<100 or data[60:68]!=b"BOOKMOBI":
        raise ValueError("Unsupported MOBI header")
    count=struct.unpack_from(">H",data,76)[0]
    if not 2<=count<=100000:raise ValueError("Record count out of range")
    offsets=[struct.unpack_from(">I",data,78+i*8)[0] for i in range(count)]
    if offsets!=sorted(offsets) or offsets[-1]>=len(data):
        raise ValueError("Invalid record offsets")
    header=data[offsets[0]:offsets[1]]
    compression,text_len,num_records,rec_size=struct.unpack_from(">HxxIHH",header)
    if not 0<text_len<100_000_000 or num_records>=count:
        raise ValueError("Invalid MOBI text size")
    if not 1<=rec_size<=16384 or compression not in (1,2):
        raise ValueError("Unsupported PalmDOC compression")
    parts=[]
    for i in range(1,num_records+1):
        chunk=data[offsets[i]:offsets[i+1] if i+1<count else len(data)]
        parts.append(chunk[:rec_size] if compression==1 else palmdoc(chunk,rec_size))
    raw=b"".join(parts)[:text_len]
    if len(raw)<text_len:raise ValueError("MOBI text truncated")
    encoding=struct.unpack_from(">I",header,16+12)[0] if header[16:20]==b"MOBI" else 65001
    codec={65001:"utf-8",1252:"cp1252"}.get(encoding,"utf-8")
    try:return raw.decode(codec)
    except UnicodeDecodeError:return raw.decode("utf-8","replace")

def epub(source):
    with zipfile.ZipFile(source) as archive:
        names=set(archive.namelist())
        opf=None
        try:
            root=ET.fromstring(archive.read("META-INF/container.xml"))
            for item in root.iter():
                if item.tag.endswith("rootfile"):
                    opf=item.attrib.get("full-path")
                    break
        except (KeyError,ET.ParseError):pass
        order=[]
        if opf and opf in names:
            root=ET.fromstring(archive.read(opf))
            base=str(pathlib.PurePosixPath(opf).parent)
            from posixpath import normpath,join
            items={x.attrib["id"]:x.attrib["href"] for x in root.iter()
                   if x.tag.endswith("item") and "id" in x.attrib and "href" in x.attrib}
            order=[normpath(join(base,items[x.attrib["idref"]])) for x in root.iter()
                   if x.tag.endswith("itemref") and x.attrib.get("idref") in items]
        order=[x for x in order if x in names and x.lower().endswith((".html",".xhtml",".htm"))]
        if not order:
            order=sorted(x for x in names if x.lower().endswith((".html",".xhtml",".htm")))
        if not order:raise ValueError("EPUB has no readable documents")
        return "\n\n".join(archive.read(x).decode("utf-8","replace") for x in order)

def extract(source,target):
    if not source.is_file():raise ValueError("Source file missing")
    ext=source.suffix.lower()
    if ext==".mobi":text=mobi(source)
    elif ext==".epub":text=epub(source)
    elif ext in {".txt",".md"}:text=source.read_text("utf-8")
    else:raise ValueError("Unsupported source type")
    if ext in {".epub",".mobi"}:
        parser=BookText()
        parser.feed(text)
        text=parser.text()
    if len(text)<100:raise ValueError("No meaningful text extracted")
    target.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    with target.open("x",encoding="utf-8") as f:f.write(text)
    try:target.chmod(0o600)
    except OSError:pass
    return {"characters":len(text),"approxWords":len(text.split()),"status":"PRIVATE_SOURCE_EXTRACTED"}

if __name__=="__main__":
    if len(sys.argv)!=3:raise SystemExit("usage: source-extract.py SOURCE PRIVATE_OUTPUT")
    print(json.dumps(extract(pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]))))
