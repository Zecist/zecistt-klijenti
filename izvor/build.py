# izvor/src.html -> aplikacija u korenu projekta. Pokreni iz foldera izvor: python3 build.py
import re,hashlib
page=open('src.html').read()
pwa='''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="ikonica-180.png"><link rel="icon" href="ikonica-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Zecistt klijenti">
<meta name="theme-color" content="#ffffff">'''
app=re.sub(r'<meta name="claude:search"[^>]*>\n','',page.replace("<!--PWA-->",pwa))
open('../index.html','w').write(app)
m=open('../manifest.webmanifest').read().replace('#0f1014','#ffffff');open('../manifest.webmanifest','w').write(m)
sw=open('../sw.js').read();v=hashlib.sha1((app+m).encode()).hexdigest()[:8]
open('../sw.js','w').write(re.sub(r"dva-[0-9a-f]{8}'","dva-"+v+"'",sw,count=1))
