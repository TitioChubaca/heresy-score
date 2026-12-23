"""Build a portable loopback kit. Never invokes ADB or opens a device."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

here = Path(__file__).resolve().parent
destination = Path(sys.argv[1])
with tempfile.TemporaryDirectory() as temp:
    app = Path(temp) / 'app'
    subprocess.run(['node', str(here / 'build.js'), str(app)], check=True)
    digest = hashlib.sha256((app / 'audit-manifest.json').read_bytes()).hexdigest()
    files = {'app/' + file.relative_to(app).as_posix():file.read_bytes()
             for file in sorted(app.rglob('*')) if file.is_file()}
    for name in ['serve.js', 'build.js', 'iniciar.js']:
        files[name] = (here / name).read_bytes()
    files['Testar-A54.cmd'] = b'@echo off\r\ncd /d "%~dp0"\r\nnode iniciar.js\r\nif errorlevel 1 pause\r\n'
    files['LEIA-ME.txt'] = ("""Archivum 0.20 | Candidata local · #12

Este pacote não foi homologado no aparelho. Use apenas em teste USB autorizado.
Extraia o ZIP em pasta nova. Requer Node 22+ e Android platform-tools oficial.
No PC, com somente o A54 conectado e autorizado, execute Testar-A54.cmd.
Abra a URL exibida no Chrome do aparelho. Use um perfil de teste sem dados reais.
A porta 43873 é exclusiva desta candidata. Se já houver dados, interrompa sem apagar.
Pressione Enter no PC ao fim para retirar o mapeamento USB temporário.

A biblioteca tem quatro livros. Legion Parte I, capítulo 3 possui link de catálogo.
Iniciar e abrir Spotify salva o relógio local e pede abertura da lista externa.
A reprodução continua sob controle do Spotify. Não há login ou sincronização.
O backup de teste contém anotações em texto aberto. Não use perfis da versão publicada.

SHA-256 do manifesto de arquivos
""" + digest + '\n').encode('utf-8')
    with zipfile.ZipFile(destination, 'x') as z:
        for name, content in files.items():
            z.writestr(zipfile.ZipInfo(name), content, compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(destination) as z:
        assert z.testzip() is None
print(destination, hashlib.sha256(destination.read_bytes()).hexdigest())
