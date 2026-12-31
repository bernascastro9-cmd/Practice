#!/usr/bin/env python3
"""Practice — build.

The code you edit lives in src/. This script makes the files the site serves:
  app.css   every stylesheet (fake-book, the page's own styles, theme, interface, pieces) in their original order, minified
  core.js   interface.js, minified (it runs straight away, before the rest)
  app.js    the other scripts that ran after the page loaded, in their original order, each minified on its own
  index.html  src/index.html with those three files in place of the old ones, versioned by content
  sw.js     src/sw.js with the version and the list of files to keep offline

Versions come from the content, so a file's address only changes when the file does (no more hand-made ?v=).
Needs node with terser and csso (BUILD_NODE_MODULES points to their folder).
Run:  python3 build.py
"""
import hashlib, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
NM = os.environ.get('BUILD_NODE_MODULES', '/home/claude/build/node_modules')

def rd(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def wr(p, s): open(os.path.join(ROOT, p), 'w', encoding='utf-8').write(s)
def h(s): return hashlib.sha1(s.encode('utf-8')).hexdigest()[:10]

def node(script, data):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(script); path = f.name
    try:
        r = subprocess.run(['node', path], input=data, capture_output=True, text=True, env={**os.environ, 'NODE_PATH': NM})
    finally:
        os.unlink(path)
    if r.returncode: sys.exit('build failed:\n' + r.stderr)
    return r.stdout

MIN_JS = r"""
const {minify}=require('terser');let src='';process.stdin.on('data',d=>src+=d).on('end',async()=>{
 const r=await minify(src,{ecma:2020,compress:{passes:2,keep_fargs:true,keep_fnames:false},mangle:{toplevel:false},format:{comments:false}});
 process.stdout.write(r.code)});"""
MIN_CSS = r"""
const csso=require('csso');let src='';process.stdin.on('data',d=>src+=d).on('end',()=>{
 process.stdout.write(csso.minify(src,{restructure:false,comments:false}).css)});"""

html = rd('index.html')

# ---- styles: from the fake-book.css link to the pieces.css link, links and <style> blocks in order, become app.css
m = re.search(r'<link rel="stylesheet" href="fake-book\.css[^"]*">.*?<link rel="stylesheet" href="pieces\.css[^"]*">', html, re.S)
if not m: sys.exit('styles block not found in src/index.html')
parts = []
for tag in re.finditer(r'<link rel="stylesheet" href="([^"?]+)[^"]*">|<style[^>]*>(.*?)</style>', m.group(0), re.S):
    parts.append(rd(tag.group(1)) if tag.group(1) else tag.group(2))
css = node(MIN_CSS, '\n'.join(parts))
wr('app.css', css)

# ---- scripts: interface.js alone (it runs during page load); every deferred script into app.js
core = node(MIN_JS, rd('interface.js'))
wr('core.js', core)
deferred = re.findall(r'<script src="([^"?]+)[^"]*" defer></script>', html)
bundle = '\n;\n'.join('/* ' + f + ' */\n' + node(MIN_JS, rd(f)) for f in deferred) + '\n'
wr('app.js', bundle)

v_css, v_core, v_app = h(css), h(core), h(bundle)
out = html.replace(m.group(0), '<link rel="stylesheet" href="app.css?v=%s">' % v_css)
out = re.sub(r'<script src="interface\.js[^"]*"></script>', '<script src="core.js?v=%s"></script>' % v_core, out)
first = True
def one(mt):
    global first
    if first:
        first = False
        return '<script src="app.js?v=%s" defer></script>' % v_app
    return ''
out = re.sub(r'<script src="[^"]+" defer></script>\n?', one, out)
wr('index.html', out)

# ---- service worker
version = 'pp-' + h(out + css + core + bundle)
sw = rd('sw.js')
sw = re.sub(r"const VERSION='[^']*';", "const VERSION='%s';" % version, sw)
core_list = ['./', 'index.html', 'app.css', 'core.js', 'app.js', 'favicon.svg', 'manifest.webmanifest', 'samples/manifest.json', 'icons/apple-touch-icon.png', 'icons/icon-192.png']
sw = re.sub(r"const CORE=\[[^\]]*\];", 'const CORE=' + json.dumps(core_list).replace('"', "'").replace(', ', ',') + ';', sw)
wr('sw.js', sw)

kb = lambda s: round(len(s.encode('utf-8')) / 1024, 1)
print('app.css %s KB · core.js %s KB · app.js %s KB (%d scripts) · index.html %s KB · %s' % (kb(css), kb(core), kb(bundle), len(deferred), kb(out), version))
