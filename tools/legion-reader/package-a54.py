"""Build a portable loopback kit. Never invokes ADB or opens a device."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import tempfile
import zipfile

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("destination", type=Path)
parser.add_argument("--directory", action="store_true", help="Prepare a new standalone folder without compression")
args = parser.parse_args()
destination = args.destination
with tempfile.TemporaryDirectory() as temp:
    app = Path(temp) / 'app'
    subprocess.run(['node', str(here / 'build.js'), str(app)], check=True)
    digest = hashlib.sha256((app / 'audit-manifest.json').read_bytes()).hexdigest()
    files = {'app/' + file.relative_to(app).as_posix():file.read_bytes()
             for file in sorted(app.rglob('*')) if file.is_file()}
    for name in ['serve.js', 'build.js', 'archive-server.js', 'iniciar.js']:
        files[name] = (here / name).read_bytes()
    files['Testar-A54.cmd'] = b'@echo off\r\ncd /d "%~dp0"\r\nnode iniciar.js\r\nif errorlevel 1 pause\r\n'
    files['LEIA-ME.txt'] = ("""Archivum 0.20 | Candidata local · #12

Este pacote não foi homologado no aparelho. Use apenas em teste USB autorizado.
Extraia o ZIP em pasta nova. Requer Node 22+ e Android platform-tools oficial.
Para acervo e análise, use Piloto-A54.cmd no checkout ou indique ARCHIVUM_CHECKOUT com o caminho desse checkout.
No PC, com somente o A54 conectado e autorizado, execute Testar-A54.cmd.
Abra a URL exibida no Chrome do aparelho. Use um perfil de teste sem dados reais.
A porta 43876 é exclusiva desta candidata. Se já houver dados, interrompa sem apagar.
Pressione Enter no PC ao fim para retirar o mapeamento USB temporário.

A biblioteca tem quatro livros. Legion Parte I, capítulos 3 e 5 a 8 possuem links de catálogo.
Iniciar e abrir Spotify salva o relógio local e pede abertura da lista externa.
A reprodução continua sob controle do Spotify. O modo externo dispensa login no leitor e não sincroniza.
O backup de teste contém anotações em texto aberto. Não use perfis da versão publicada.

SHA-256 do manifesto de arquivos
""" + digest + '\n').encode('utf-8')
    if args.directory:
        destination.mkdir()
        for name, content in files.items():
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            if name == "LEIA-ME.txt":
                content = content.replace(b"Extraia o ZIP em pasta nova.", b"Use uma pasta isolada.")
            with target.open("xb") as output:
                output.write(content)
            assert target.read_bytes() == content
        print(destination, "manifest SHA-256", digest)
    else:
        with zipfile.ZipFile(destination, 'x') as z:
            for name, content in files.items():
                z.writestr(zipfile.ZipInfo(name), content, compress_type=zipfile.ZIP_DEFLATED)
        with zipfile.ZipFile(destination) as z:
            assert z.testzip() is None
        print(destination, hashlib.sha256(destination.read_bytes()).hexdigest())
