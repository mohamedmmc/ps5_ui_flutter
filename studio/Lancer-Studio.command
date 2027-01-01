#!/usr/bin/env python3
"""Studio MMC. L'aperçu et les fichiers publics compilés d'Astro partagent la même origine."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import mimetypes, re, sys, webbrowser
base=Path(__file__).resolve().parent
# In the repository the site is in ../dist. In a shared folder (bundle.py partage) this file sits at its root.
shared=(base/'studio/index.html').is_file()
public=base if shared else (base.parent/'dist').resolve()
page=base/'studio/index.html' if shared else base/'dist/MMC-Studio.html'
port=63454
address=f'http://127.0.0.1:{port}/studio/'
class Studio(BaseHTTPRequestHandler):
    def do_GET(self):
        self.serve(True)
    def do_HEAD(self):
        self.serve(False)
    def log_message(self,*a):
        pass
    def serve(self,send):
        if self.headers.get("Host") not in (f'127.0.0.1:{port}',f'localhost:{port}'):
            self.send_error(403);return
        url=unquote(urlsplit(self.path).path)
        if any(part.startswith('.') for part in url.split('/')) or '\x00' in url:
            self.send_error(404);return
        if url=='/studio':
            self.send_response(301);self.send_header('Location','/studio/');self.send_header('Content-Length','0');self.end_headers();return
        studio=url in ('/studio/','/studio/index.html')
        if studio:
            path=page
        else:
            # The pictures of the desk are beside its page; everything else belongs to the site.
            root,name=(page.parent,url[8:]) if url.startswith('/studio/media/') else (public,url.lstrip('/'))
            path=(root/name).resolve()
            if path.is_dir():path=(path/'index.html').resolve()
            if root not in path.parents:
                self.send_error(404);return
        if not path.is_file():
            self.send_error(404);return
        size=path.stat().st_size
        mime=mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
        content=None
        if not studio and path.suffix in {'.html','.json'}:
            text=path.read_text()
            for sep in ('&','&amp;'):
                text=text.replace('Développeur Flutter '+sep+' Node.js','Développeur full-stack '+sep+' game dev').replace('Flutter '+sep+' Node.js Developer','Full-stack '+sep+' game developer')
            content=text.encode()
            size=len(content)
        first,last=0,size-1
        match=re.fullmatch(r'bytes=(\d*)-(\d*)',self.headers.get('Range',''))
        if match:
            a,b=match.groups()
            if a:
                first=int(a)
                if b:last=min(last,int(b))
            elif b:first=max(0,size-int(b))
            if first>last:
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.end_headers();return
        self.send_response(206 if match else 200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(1+last-first))
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Cache-Control','no-store' if studio or content else 'private, max-age=3600')
        if match:self.send_header('Content-Range',f'bytes {first}-{last}/{size}')
        self.end_headers()
        if not send:return
        try:
            if content is not None:self.wfile.write(content[first:last+1]);return
            with path.open('rb') as f:
                f.seek(first)
                while first<=last:
                    data=f.read(min(128*1024,1+last-first))
                    if not data:break
                    self.wfile.write(data);first+=len(data)
        except (ConnectionResetError,BrokenPipeError):pass
if __name__=='__main__':
    try:server=ThreadingHTTPServer(('127.0.0.1',port),Studio)
    except OSError as e:
        import errno
        if e.errno!=errno.EADDRINUSE:raise
        server=None
    print(address,flush=True)
    if not (public/'fr/index.html').is_file():print('Le site compilé manque dans '+str(public)+' : la PS5, les captures et les vidéos ne marcheront pas.',flush=True)
    if '--serve' not in sys.argv:webbrowser.open(address)
    if server:
        try:server.serve_forever()
        except KeyboardInterrupt:pass
