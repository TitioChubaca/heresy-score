"""Spoiler-safe, offline diagnostic for reader-supplied unencrypted MOBI 6/PalmDOC.
No prose, scene titles, source hash or future unit measurements are written.
This checks text coverage and provisional duration ONLY, not editorial or audio approval.
Requires lxml installed. Run with an explicitly authorized private MOBI path.
"""
import json, pathlib, re, struct, sys
from lxml import html

def extract(source):
    data=source.read_bytes()
    if len(data)>30_000_000: raise ValueError("input size")
    records=struct.unpack_from(">H",data,76)[0]
    offsets=[struct.unpack_from(">I",data,78+8*i)[0] for i in range(records)]+[len(data)]
    if offsets!=sorted(set(offsets)) or offsets[0]<78+8*records: raise ValueError("invalid record offsets")
    header=data[offsets[0]:offsets[1]]
    if header[16:20]!=b"MOBI" or struct.unpack_from(">H",header,0)[0]!=2 or struct.unpack_from(">H",header,12)[0]!=0 or struct.unpack_from(">I",header,28)[0]!=65001 or struct.unpack_from(">I",header,36)[0]!=6:
        raise ValueError("unsupported MOBI: no fallback extraction")
    length=struct.unpack_from(">I",header,4)[0]; count=struct.unpack_from(">H",header,8)[0]
    flags=struct.unpack_from(">H",header,0xf2)[0]
    if not 0<count<records or length>30_000_000: raise ValueError("invalid size")
    def strip(chunk):
        f=flags>>1
        while f:
            if f&1:
                value=0;shift=0
                for c in reversed(chunk):
                    value|=(c&127)<<shift;shift+=7
                    if c&128:break
                    if shift>28:raise ValueError("invalid trailer")
                else:raise ValueError("trailer terminator")
                if not 0<value<=len(chunk):raise ValueError("trailer size")
                chunk=chunk[:-value]
            f>>=1
        if flags&1:chunk=chunk[:-((chunk[-1]&3)+1)]
        return chunk
    def decompress(chunk):
        result=bytearray();i=0
        while i<len(chunk):
            c=chunk[i];i+=1
            if 1<=c<=8:
                if i+c>len(chunk):raise ValueError("literal bounds")
                result.extend(chunk[i:i+c]);i+=c
            elif c<=127:result.append(c)
            elif c>=192:result.extend((32,c^128))
            else:
                if i>=len(chunk):raise ValueError("pair bounds")
                pair=(c<<8)|chunk[i];i+=1;distance=(pair>>3)&2047;n=(pair&7)+3
                if not 0<distance<=len(result):raise ValueError("backreference")
                for _ in range(n):result.append(result[-distance])
        return result
    raw=b"".join(decompress(strip(data[offsets[i]:offsets[i+1]])) for i in range(1,count+1))
    if len(raw)!=length:raise ValueError("decompressed length mismatch")
    return html.fromstring(raw.decode("utf-8","strict"))

def diagnose(source, draft):
    # Use only the first three chapter boundaries in Part One after the table of contents.
    doc=extract(source);paragraphs=[" ".join(p.text_content().split()) for p in doc.xpath("//p")]
    parts=[i for i,t in enumerate(paragraphs) if t.upper()=="PART ONE"]
    if len(parts)<2:raise ValueError("part boundaries")
    boundaries=[i for i,t in enumerate(paragraphs) if i>parts[1] and t.upper() in ("ONE","TWO","THREE","FOUR")][:4]
    if len(boundaries)!=4 or [paragraphs[i].upper() for i in boundaries]!=["ONE","TWO","THREE","FOUR"]:raise ValueError("chapter boundaries")
    wc=lambda text:len(re.findall(r"\b[\w]+(?:[’'-][\w]+)*\b",text,re.UNICODE))
    results=[]
    for unit,(a,b) in enumerate(zip(boundaries,boundaries[1:]),1):
        ps=[t for t in paragraphs[a+1:b] if t];quote=[t for t in ps if t.startswith(("“","‘",'"',"'"))]
        results.append({"unitId":f"p1-ch{unit:02d}","nonemptyParagraphs":len(ps),"wordTokens":sum(map(wc,ps)),"quoteLeadingParagraphs":len(quote),"quoteLeadingWordTokens":sum(map(wc,quote))})
    count=results[-1]["wordTokens"];main=draft["mainPlaylistLengthApproxSeconds"];tail=draft["withOptionalTailApproxSeconds"]
    cumulative=0
    for item in draft["cues"]:
        if item["cumulativeStartApproxSeconds"]!=cumulative:raise ValueError("cumulative draft mismatch")
        cumulative+=item["catalogDurationApproxSeconds"]
    if cumulative!=tail:raise ValueError("duration mismatch")
    return {"status":"PROVISIONAL_NOT_APPROVED","sourceCoverage":"PalmDOC exact declared byte length; strict UTF-8; all nonempty paragraphs including quotation starts; lexical word tokens, not semantic dialogue classification or scene analysis","units":results,
        "draftWordCountApprox":draft["sourceLengthWordsApprox"],"mainCatalogSeconds":main,"withOptionalTailCatalogSeconds":tail,
        "paceScenarios":[{"wpm":pace,"readingSeconds":round(60*count/pace),"mainMinusReadingSeconds":main-round(60*count/pace),"withTailMinusReadingSeconds":tail-round(60*count/pace)} for pace in (135,145,165)],
        "pending":["observed reader pace","private semantic reanchor entry/cover","exact Spotify recordings and durations","full authorized audio dynamics and dialogue compatibility","reader review"],"approval":False}

if __name__=="__main__":
    if len(sys.argv)!=2:raise SystemExit("usage: python editorial-check.py PRIVATE_MOBI_PATH")
    draft=json.loads((pathlib.Path(__file__).resolve().parents[2]/"docs/LEGION_V020_C03_SCORE_DRAFT.json").read_text(encoding="utf-8"))
    print(json.dumps(diagnose(pathlib.Path(sys.argv[1]),draft),ensure_ascii=False,indent=2))
