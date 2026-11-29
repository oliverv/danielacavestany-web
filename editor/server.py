"""Local-only editorial workspace. Run after npm run build."""
import html
import io
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs, urlencode
from PIL import Image, ImageOps, UnidentifiedImageError

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
DATA = Path(os.environ.get("DANIELA_EDITOR_DATA", ROOT / ".editor-data"))
MEDIA = DATA / "media"
PORT = int(os.environ.get("DANIELA_EDITOR_PORT", 5185))
ORIGIN = f"http://127.0.0.1:{PORT}"
MEDIA.mkdir(exist_ok=True, parents=True)
DB = DATA / "catalogue.sqlite"
SEED = json.loads((ROOT / "content/bali.json").read_text())
ID = re.compile(r"[A-Za-z0-9_-]{1,100}")
Image.MAX_IMAGE_PIXELS = 55_000_000


def initialise():
    with sqlite3.connect(DB) as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS series(id TEXT PRIMARY KEY, revision INTEGER, body TEXT);
            CREATE TABLE IF NOT EXISTS media(src TEXT PRIMARY KEY, width INTEGER, height INTEGER);
        """)
        db.execute("INSERT OR IGNORE INTO series VALUES (?,1,?)", ("bali", json.dumps(SEED)))
        for chapter in SEED["chapters"]:
            db.executemany("INSERT OR IGNORE INTO media VALUES (?,?,?)",
                           [(p["src"], p["width"], p["height"]) for p in chapter["photos"]])


def check_series(s, db):
    def check(value, message):
        if not value:
            raise ValueError(message)
    def bilingual(pair):
        return isinstance(pair, dict) and all(isinstance(pair.get(k), str) for k in ("es", "en"))
    check(isinstance(s, dict) and ID.fullmatch(s["id"]), "Identificador inválido.")
    check(bilingual(s["title"]) and s["title"]["es"].strip(), "Escribe el título de la serie.")
    check(bilingual(s["intro"]) and len(s["chapters"]) == 3, "La serie necesita tres capítulos.")
    seen = set()
    for c in s["chapters"]:
        check(ID.fullmatch(c["id"]) and c["id"] not in seen, "Capítulo duplicado.")
        seen.add(c["id"])
        check(bilingual(c["title"]) and c["title"]["es"].strip(), "Nombra los tres capítulos.")
        for p in c["photos"]:
            check(ID.fullmatch(p["id"]) and p["id"] not in seen, "Fotografía duplicada.")
            seen.add(p["id"])
            check(isinstance(p["title"], str) and p["title"].strip(), "Cada fotografía necesita un título.")
            check(isinstance(p["place"], str) and bilingual(p["alt"]), "Revisa los datos de la fotografía.")
            dimensions = db.execute("SELECT width,height FROM media WHERE src=?", (p["src"],)).fetchone()
            check(dimensions, "Imagen desconocida.")
            p["width"], p["height"] = dimensions


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, mime="application/json"):
        if mime == "application/json":
            body = json.dumps(body, ensure_ascii=False).encode()
        elif isinstance(body, str):
            body = body.encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") != f"127.0.0.1:{PORT}":
            return self.reply(403, {})
        url = urlsplit(self.path)
        path = url.path
        with sqlite3.connect(DB) as db:
            if path == "/api/catalogue":
                rows = db.execute("SELECT revision,body FROM series ORDER BY rowid")
                media = db.execute("SELECT src,width,height FROM media")
                return self.reply(200, {"series": [dict(revision=r, **json.loads(s)) for r,s in rows],
                                        "media": [dict(src=s,width=w,height=h) for s,w,h in media]})
            if path == "/vista":
                q = parse_qs(url.query)
                key = q.get("serie", ["bali"])[0]
                lang = "en" if q.get("lang") == ["en"] else "es"
                row = db.execute("SELECT body FROM series WHERE id=?", (key,)).fetchone()
                if not row:
                    return self.reply(404, {})
                series = json.loads(row[0])
                page = "portfolio-en.html" if lang == "en" else "portfolio.html"
                shell = (DIST / page).read_text()
                content = subprocess.check_output(["node", str(ROOT/"editor/render-preview.mjs")],
                    input=json.dumps(dict(series=series,lang=lang)).encode()).decode()
                shell = re.sub(r'(<div id="series-catalogue">).*?(</div><!--series-end-->)',
                               lambda m:m[1]+content+m[2], shell, flags=re.S)
                other = "portfolio.html" if lang == "en" else "portfolio-en.html"
                alt = "/vista?" + html.escape(urlencode(dict(serie=key,lang="es" if lang=="en" else "en")))
                shell = shell.replace(f'href="{other}"', f'href="{alt}"')
                if key != "bali":
                    shell = re.sub(r'<section class="stage-full".*?</section>\s*<div class="stage-label">.*?</div>', '', shell, flags=re.S)
                    shell = shell.replace('Bali — Land and offering',html.escape(series["title"]["en"] or series["title"]["es"])).replace('Bali — Tierra y ofrenda',html.escape(series["title"]["es"]))
                return self.reply(200, shell, "text/html; charset=utf-8")
        if path in ("/", "/editor.js", "/editor.css"):
            file = ROOT/"editor"/({"/":"index.html"}.get(path,path[1:]))
        elif re.fullmatch(r"/media/[a-f0-9]{32}\.jpg", path):
            file = MEDIA / path.split("/")[-1]
        else:
            file = (DIST / path.lstrip("/")).resolve()
            if not file.is_relative_to(DIST) or not file.is_file():
                return self.reply(404, {})
        import mimetypes
        return self.reply(200, file.read_bytes(), mimetypes.guess_type(file)[0] or "application/octet-stream") if file.is_file() else self.reply(404, {})

    def do_POST(self):
        if self.headers.get("Origin") != ORIGIN or self.headers.get("Host") != urlsplit(ORIGIN).netloc:
            return self.reply(403, {})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            limit = 32_000_000 if self.path == "/api/upload" else 2_000_000
            if not 0 < length <= limit:
                return self.reply(413, {"error":"Archivo demasiado grande."})
            data = self.rfile.read(length)
            with sqlite3.connect(DB) as db:
                if self.path == "/api/upload":
                    with Image.open(io.BytesIO(data)) as img:
                        if img.format not in ("JPEG","PNG","WEBP") or img.width * img.height > Image.MAX_IMAGE_PIXELS:
                            raise ValueError("Usa JPG, PNG o WebP de hasta 55 megapíxeles.")
                        img = ImageOps.exif_transpose(img).convert("RGB")
                        img.thumbnail((2000,2000))
                        key = uuid.uuid4().hex
                        img.save(MEDIA/(key+".jpg"), quality=88)
                        (MEDIA/(key+".original")).write_bytes(data)
                        src = "/media/"+key+".jpg"
                        db.execute("INSERT INTO media VALUES (?,?,?)", (src,img.width,img.height))
                        return self.reply(201,dict(src=src,width=img.width,height=img.height))
                if self.path != "/api/save":
                    return self.reply(404, {})
                series = json.loads(data)
                rev = int(series.pop("revision"))
                check_series(series, db)
                body = json.dumps(series,ensure_ascii=False)
                if rev == 0:
                    changed = db.execute("INSERT OR IGNORE INTO series VALUES (?,1,?)",(series["id"],body))
                else:
                    changed = db.execute("UPDATE series SET body=?, revision=revision+1 WHERE id=? AND revision=?",
                                         (body,series["id"],rev))
                if changed.rowcount != 1:
                    return self.reply(409, {"error":"Otra ventana guardó cambios. Conserva tu texto y vuelve a abrir la serie."})
                db.commit()
                return self.reply(200, {"revision":rev+1})
        except (ValueError, TypeError, KeyError, UnidentifiedImageError, Image.DecompressionBombError, OSError):
            return self.reply(400, {"error":"Revisa los campos obligatorios o el formato de la imagen."})


if __name__ == "__main__":
    initialise()
    print(ORIGIN, flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
