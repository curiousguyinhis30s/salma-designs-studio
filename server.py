"""
Salma Studio — Zero-Dependency ThreadingHTTPServer Backend & Static File Server.
Default port: 8787 (override with PORT env var).
"""
from __future__ import annotations

import base64
import datetime
import hmac
import json
import mimetypes
import os
import posixpath
import time
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, Optional, Tuple
from urllib.parse import unquote, urlparse

import cad_engine
import db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")

# Ensure common web & CAD MIME types are registered
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/dxf", ".dxf")


class SalmaHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True

    def __init__(
        self,
        server_address: Tuple[str, int],
        RequestHandlerClass: type,
        db_path: Optional[str] = None,
        public_dir: Optional[str] = None,
    ) -> None:
        self.db_path = db_path or os.environ.get("SALMA_DB_PATH") or db.DEFAULT_DB_PATH
        self.public_dir = public_dir or PUBLIC_DIR
        db.init_db(self.db_path)
        super().__init__(server_address, RequestHandlerClass)


class SalmaRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        if os.environ.get("SALMA_QUIET") == "1":
            return
        super().log_message(format, *args)

    @property
    def db_path(self) -> str:
        return getattr(self.server, "db_path", db.DEFAULT_DB_PATH)

    @property
    def public_dir(self) -> str:
        return getattr(self.server, "public_dir", PUBLIC_DIR)

    # ------------------------------------------------------------------
    # Response helpers
    # ------------------------------------------------------------------
    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_bytes(
        self,
        data: bytes,
        content_type: str,
        status: int = HTTPStatus.OK,
        filename: Optional[str] = None,
        cache_control: str = "no-cache",
    ) -> None:
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", content_type)
        if filename:
            self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Cache-Control", cache_control)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        if length > 10 * 1024 * 1024:
            raise ValueError("Request body too large (max 10 MB)")
        raw = self.rfile.read(length)
        if not raw:
            return {}
        parsed = json.loads(raw.decode("utf-8"))
        if not isinstance(parsed, dict):
            raise ValueError("JSON body must be an object")
        return parsed

    # ------------------------------------------------------------------
    # HTTP Verb Dispatch
    # ------------------------------------------------------------------
    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        try:
            path = unquote(urlparse(self.path).path)
            if path.startswith("/api/"):
                self._handle_api_get(path)
            else:
                self._handle_static(path)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_POST(self) -> None:
        try:
            path = unquote(urlparse(self.path).path)
            if not path.startswith("/api/"):
                self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
                return
            self._handle_api_post(path)
        except ValueError as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_PUT(self) -> None:
        try:
            path = unquote(urlparse(self.path).path)
            if not path.startswith("/api/"):
                self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
                return
            self._handle_api_put(path)
        except ValueError as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_DELETE(self) -> None:
        try:
            path = unquote(urlparse(self.path).path)
            if not path.startswith("/api/"):
                self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
                return
            self._handle_api_delete(path)
        except ValueError as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    # ------------------------------------------------------------------
    # API Handlers
    # ------------------------------------------------------------------
    def _handle_api_get(self, path: str) -> None:
        p = path.rstrip("/")
        if p == "/api/health":
            self._send_json({
                "ok": True,
                "service": "salma-studio",
                "templates": list(cad_engine.TEMPLATE_DEFAULTS.keys()),
                "layers": list(cad_engine.LAYERS.keys()),
            })
            return
        if p == "/api/bootstrap":
            self._send_json(db.get_bootstrap(self.db_path))
            return
        if p == "/api/analytics":
            self._send_json(db.get_analytics(self.db_path))
            return
        if p == "/api/radar":
            self._send_json(db.get_radar(self.db_path))
            return
        if p == "/api/catalog/meta.csv":
            host_hdr = str(self.headers.get("Host") or "127.0.0.1:8787").strip()
            proto = str(self.headers.get("X-Forwarded-Proto") or "http").strip()
            base_url = f"{proto}://{host_hdr}"
            csv_str = db.export_meta_catalog_csv(self.db_path, base_url=base_url)
            self._send_bytes(
                csv_str.encode("utf-8"),
                "text/csv; charset=utf-8",
                filename="salma-meta-catalog.csv",
                cache_control="no-store",
            )
            return
        if p == "/api/backup/download":
            db_bytes, fname = db.create_sqlite_backup_bytes(self.db_path)
            self._send_bytes(
                db_bytes,
                "application/x-sqlite3",
                filename=fname,
                cache_control="no-store",
            )
            return
        if p == "/api/backup/json":
            snap = db.export_json_snapshot(self.db_path)
            stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
            raw_json = json.dumps(snap, ensure_ascii=False, indent=2).encode("utf-8")
            self._send_bytes(
                raw_json,
                "application/json; charset=utf-8",
                filename=f"salma-studio-snapshot-{stamp}.json",
                cache_control="no-store",
            )
            return
        if p == "/api/settings":
            self._send_json(db.get_public_settings(self.db_path))
            return
        if p == "/api/auth/verify":
            settings = db.get_settings(self.db_path)
            expected_pin = str(settings.get("studio_pin") or "1234").strip()
            given_pin = str(body.get("pin") or "").strip()
            if hmac.compare_digest(given_pin, expected_pin):
                self._send_json({"ok": True})
            else:
                self._send_json({"ok": False, "error": "Wrong Studio PIN"}, HTTPStatus.UNAUTHORIZED)
            return
        if p == "/api/backup/restore":
            res = db.restore_json_snapshot(body, self.db_path)
            self._send_json(res)
            return
        if p == "/api/products":
            self._send_json(db.list_products(self.db_path))
            return
        if p.startswith("/api/products/"):
            pid = int(p.split("/")[-1])
            item = db.get_product(pid, self.db_path)
            if not item:
                self._send_json({"error": "Product not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(item)
            return
        if p == "/api/orders/export.csv":
            csv_str = db.export_orders_csv(self.db_path)
            self._send_bytes(
                csv_str.encode("utf-8"),
                "text/csv; charset=utf-8",
                filename="salma-orders.csv",
                cache_control="no-store",
            )
            return
        if p == "/api/orders":
            self._send_json(db.list_orders(self.db_path))
            return
        if p.startswith("/api/orders/"):
            oid = p.split("/")[-1]
            item = db.get_order(oid, self.db_path)
            if not item:
                self._send_json({"error": "Order not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(item)
            return
        if p == "/api/inventory":
            self._send_json(db.list_inventory(self.db_path))
            return
        if p == "/api/remnants":
            self._send_json(db.list_remnants(self.db_path))
            return
        if p == "/api/social":
            self._send_json(db.list_social_posts(self.db_path))
            return

        self._send_json({"error": f"Unknown endpoint: {path}"}, HTTPStatus.NOT_FOUND)

    def _handle_api_post(self, path: str) -> None:
        p = path.rstrip("/")
        body = self._read_json_body()

        if p == "/api/auth/verify":
            settings = db.get_settings(self.db_path)
            expected_pin = str(settings.get("studio_pin") or "1234").strip()
            given_pin = str(body.get("pin") or "").strip()
            if hmac.compare_digest(given_pin, expected_pin):
                self._send_json({"ok": True})
            else:
                self._send_json({"ok": False, "error": "Wrong Studio PIN"}, HTTPStatus.UNAUTHORIZED)
            return
        if p == "/api/backup/restore":
            res = db.restore_json_snapshot(body, self.db_path)
            self._send_json(res)
            return
        if p == "/api/products":
            created = db.create_product(body, self.db_path)
            self._send_json(created, HTTPStatus.CREATED)
            return
        if p == "/api/orders":
            created = db.create_order(body, self.db_path)
            self._send_json(created, HTTPStatus.CREATED)
            return
        if p.startswith("/api/orders/") and p.endswith("/approve"):
            parts = p.split("/")
            oid = parts[3] if len(parts) >= 5 else ""
            if not oid:
                self._send_json({"error": "Order ID required"}, HTTPStatus.BAD_REQUEST)
                return
            approved = db.approve_order_proof(oid, body, self.db_path)
            if not approved:
                self._send_json({"error": "Order not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(approved)
            return
        if p == "/api/ai/generate-image":
            self._handle_ai_generate_image(body)
            return
        if p == "/api/inventory":
            created = db.create_inventory(body, self.db_path)
            self._send_json(created, HTTPStatus.CREATED)
            return
        if p == "/api/remnants":
            created = db.create_remnant(body, self.db_path)
            self._send_json(created, HTTPStatus.CREATED)
            return
        if p.startswith("/api/remnants/") and p.endswith("/consume"):
            parts = p.split("/")
            rid = int(parts[3]) if len(parts) >= 5 else -1
            res = db.consume_remnant(rid, self.db_path)
            if not res:
                self._send_json({"error": "Remnant not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(res)
            return
        if p == "/api/social":
            created = db.create_social_post(body, self.db_path)
            self._send_json(created, HTTPStatus.CREATED)
            return

        # CAD Engine endpoints
        if p == "/api/cad/preview":
            design = cad_engine.build_design(body)
            mockup_params = dict(design["params"])
            if "led" in body:
                mockup_params["led"] = body["led"]
            svg_mockup = cad_engine.export_mockup_svg(design["geometry"], mockup_params)
            toolpath = cad_engine.build_toolpath_simulation(design["geometry"], design["params"])
            pr = design["params"]
            remnant_match = cad_engine.match_remnants(
                pr["w_mm"], pr["h_mm"], pr["qty"], pr["template_id"], db.list_remnants(self.db_path)
            )
            shipping = cad_engine.compute_shipping_box(
                pr["w_mm"],
                pr["h_mm"],
                pr["qty"],
                pr["template_id"],
                city=str(body.get("city") or "Chennai"),
                pincode=str(body.get("pincode") or ""),
            )
            self._send_json({
                "params": design["params"],
                "geometry": design["geometry"],
                "dfm": design["dfm"],
                "nesting": design["nesting"],
                "bom": design["bom"],
                "svg_preview": design["svg_preview"],
                "svg_machine": design["svg_preview"],
                "svg_mockup": svg_mockup,
                "toolpath": toolpath,
                "remnant_match": remnant_match,
                "shipping": shipping,
            })
            return

        if p == "/api/cad/export/gcode":
            design = cad_engine.build_design(body)
            gcode_str = cad_engine.export_gcode(design["geometry"], design["params"])
            oid = design["params"]["order_id"]
            tid = design["params"]["template_id"]
            filename = f"{oid}_{tid}.nc"
            self._send_bytes(
                gcode_str.encode("utf-8"),
                "text/plain; charset=utf-8",
                filename=filename,
                cache_control="no-store",
            )
            return

        if p == "/api/cad/nest-batch":
            sheet_size = str(body.get("sheet_size") or "1325")
            kerf_mm = float(body.get("kerf_mm") or 10.0)
            if isinstance(body.get("orders"), list):
                batch_orders = body["orders"]
            else:
                all_orders = db.list_orders(self.db_path)
                order_ids = body.get("order_ids")
                if isinstance(order_ids, list) and len(order_ids) > 0:
                    id_set = {str(x) for x in order_ids}
                    batch_orders = [o for o in all_orders if str(o.get("id")) in id_set]
                else:
                    stages = body.get("stages")
                    if isinstance(stages, list) and len(stages) > 0:
                        st_set = set(stages)
                        batch_orders = [o for o in all_orders if o.get("stage") in st_set]
                    else:
                        batch_orders = [o for o in all_orders if o.get("stage") == "Advance Paid"]
            nested = cad_engine.nest_multiple_orders(
                batch_orders, sheet_size=sheet_size, kerf_mm=kerf_mm
            )
            self._send_json(nested)
            return

        if p == "/api/cad/export/dxf":
            design = cad_engine.build_design(body)
            include_layers = body.get("include_layers")
            if include_layers is not None and not isinstance(include_layers, list):
                include_layers = None
            dxf_str = cad_engine.export_dxf(design["geometry"], include_layers=include_layers)
            oid = design["params"]["order_id"]
            tid = design["params"]["template_id"]
            filename = f"{oid}_{tid}.dxf"
            self._send_bytes(
                dxf_str.encode("utf-8"),
                "application/dxf",
                filename=filename,
                cache_control="no-store",
            )
            return

        if p == "/api/cad/export/svg":
            design = cad_engine.build_design(body)
            oid = design["params"]["order_id"]
            tid = design["params"]["template_id"]
            filename = f"{oid}_{tid}.svg"
            self._send_bytes(
                design["svg_preview"].encode("utf-8"),
                "image/svg+xml; charset=utf-8",
                filename=filename,
                cache_control="no-store",
            )
            return

        if p == "/api/cad/export/pack":
            zip_bytes, filename = cad_engine.build_cut_pack_zip(body)
            self._send_bytes(
                zip_bytes,
                "application/zip",
                filename=filename,
                cache_control="no-store",
            )
            return

        self._send_json({"error": f"Unknown endpoint: {path}"}, HTTPStatus.NOT_FOUND)

    def _handle_api_put(self, path: str) -> None:
        p = path.rstrip("/")
        body = self._read_json_body()

        if p == "/api/settings":
            updated = db.update_settings(body, self.db_path)
            self._send_json(db.sanitize_settings(updated))
            return
        if p.startswith("/api/products/"):
            pid = int(p.split("/")[-1])
            updated = db.update_product(pid, body, self.db_path)
            if not updated:
                self._send_json({"error": "Product not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(updated)
            return
        if p.startswith("/api/orders/"):
            oid = p.split("/")[-1]
            updated = db.update_order(oid, body, self.db_path)
            if not updated:
                self._send_json({"error": "Order not found"}, HTTPStatus.NOT_FOUND)
                return
            if isinstance(updated, dict) and updated.get("requires_balance_gate"):
                self._send_json(updated, HTTPStatus.CONFLICT)
                return
            self._send_json(updated)
            return
        if p.startswith("/api/inventory/"):
            iid = int(p.split("/")[-1])
            updated = db.update_inventory(iid, body, self.db_path)
            if not updated:
                self._send_json({"error": "Inventory item not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(updated)
            return
        if p.startswith("/api/social/"):
            sid = int(p.split("/")[-1])
            updated = db.update_social_post(sid, body, self.db_path)
            if not updated:
                self._send_json({"error": "Social post not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(updated)
            return

        self._send_json({"error": f"Unknown endpoint: {path}"}, HTTPStatus.NOT_FOUND)

    def _handle_api_delete(self, path: str) -> None:
        p = path.rstrip("/")

        if p.startswith("/api/products/"):
            pid = int(p.split("/")[-1])
            ok = db.delete_product(pid, self.db_path)
            self._send_json({"deleted": ok}, HTTPStatus.OK if ok else HTTPStatus.NOT_FOUND)
            return
        if p.startswith("/api/orders/"):
            oid = p.split("/")[-1]
            ok = db.delete_order(oid, self.db_path)
            self._send_json({"deleted": ok}, HTTPStatus.OK if ok else HTTPStatus.NOT_FOUND)
            return
        if p.startswith("/api/inventory/"):
            iid = int(p.split("/")[-1])
            ok = db.delete_inventory(iid, self.db_path)
            self._send_json({"deleted": ok}, HTTPStatus.OK if ok else HTTPStatus.NOT_FOUND)
            return
        if p.startswith("/api/remnants/"):
            rid = int(p.split("/")[-1])
            ok = db.delete_remnant(rid, self.db_path)
            self._send_json({"deleted": ok}, HTTPStatus.OK if ok else HTTPStatus.NOT_FOUND)
            return
        if p.startswith("/api/social/"):
            sid = int(p.split("/")[-1])
            ok = db.delete_social_post(sid, self.db_path)
            self._send_json({"deleted": ok}, HTTPStatus.OK if ok else HTTPStatus.NOT_FOUND)
            return

        self._send_json({"error": f"Unknown endpoint: {path}"}, HTTPStatus.NOT_FOUND)

    # ------------------------------------------------------------------
    # Optional Gemini AI Scene Generation Hook (stdlib urllib only)
    # ------------------------------------------------------------------
    def _handle_ai_generate_image(self, body: Dict[str, Any]) -> None:
        settings = db.get_settings(self.db_path)
        api_key = str(settings.get("gemini_api_key") or "").strip() or str(
            os.environ.get("GEMINI_API_KEY") or ""
        ).strip()
        if not api_key:
            self._send_json({
                "ok": False,
                "needs_key": True,
                "message": "Add your Gemini API key in Website CMS → AI Settings to generate custom room scenes.",
            })
            return

        prompt = str(body.get("prompt") or "").strip()
        if not prompt:
            product = str(body.get("product") or "Allah & Muhammad Wall Frame Pair").strip()
            finish = str(body.get("finish") or "Burmese Teak & Mirror Gold").strip()
            room = str(body.get("room") or "modern Chennai living room with warm evening light").strip()
            prompt = (
                f"Photorealistic architectural interior photo of {product} in {finish} finish "
                f"mounted neatly on the wall of a {room}, soft 3000K backlit halo glow, natural shadows, sharp focus."
            )

        img_bytes: Optional[bytes] = None
        last_err = ""

        # 1) Try Gemini 2.5 Flash Image generateContent endpoint
        gemini_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent"
        gemini_payload = json.dumps({
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"]},
        }).encode("utf-8")
        try:
            req = urllib.request.Request(
                gemini_url,
                data=gemini_payload,
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": api_key,
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for cand in data.get("candidates", []):
                for part in cand.get("content", {}).get("parts", []):
                    inline = part.get("inlineData") or part.get("inline_data")
                    if inline and inline.get("data"):
                        img_bytes = base64.b64decode(inline["data"])
                        break
                if img_bytes:
                    break
        except urllib.error.HTTPError as exc:
            last_err = f"Gemini HTTP {exc.code}"
        except Exception as exc:
            last_err = str(exc)

        # 2) Fallback to Imagen 3 predict endpoint if needed
        if not img_bytes:
            imagen_url = "https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict"
            imagen_payload = json.dumps({
                "instances": [{"prompt": prompt}],
                "parameters": {"sampleCount": 1},
            }).encode("utf-8")
            try:
                req = urllib.request.Request(
                    imagen_url,
                    data=imagen_payload,
                    headers={
                        "Content-Type": "application/json",
                        "x-goog-api-key": api_key,
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=45) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                preds = data.get("predictions") or []
                if preds and preds[0].get("bytesBase64Encoded"):
                    img_bytes = base64.b64decode(preds[0]["bytesBase64Encoded"])
            except urllib.error.HTTPError as exc:
                last_err = f"Imagen HTTP {exc.code}"
            except Exception as exc:
                last_err = str(exc)

        if not img_bytes:
            self._send_json({
                "ok": False,
                "needs_key": False,
                "message": f"Image generation failed ({last_err or 'no image returned'}). Check your Gemini API key and quota.",
            })
            return

        gen_dir = os.path.join(self.public_dir, "images", "generated")
        os.makedirs(gen_dir, exist_ok=True)
        ts = int(time.time() * 1000)
        fname = f"ai_{ts}.png"
        out_path = os.path.join(gen_dir, fname)
        with open(out_path, "wb") as fh:
            fh.write(img_bytes)

        self._send_json({
            "ok": True,
            "image_url": f"/images/generated/{fname}",
        })

    # ------------------------------------------------------------------
    # Static File Serving
    # ------------------------------------------------------------------
    def _handle_static(self, path: str) -> None:
        route_map = {
            "/": "index.html",
            "/studio": "studio.html",
            "/studio/": "studio.html",
            "/ticket": "ticket.html",
            "/ticket/": "ticket.html",
            "/proof": "proof.html",
            "/proof/": "proof.html",
            "/slip": "slip.html",
            "/slip/": "slip.html",
        }
        rel = route_map.get(path)
        if rel is None:
            norm = posixpath.normpath(path).lstrip("/")
            rel = norm

        pub_real = os.path.realpath(self.public_dir)
        target = os.path.realpath(os.path.join(pub_real, rel))
        if not (target == pub_real or target.startswith(pub_real + os.sep)):
            self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            return
        if not os.path.isfile(target):
            self._send_json({"error": f"File not found: {path}"}, HTTPStatus.NOT_FOUND)
            return

        ctype, _ = mimetypes.guess_type(target)
        if not ctype:
            ctype = "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "image/svg+xml"):
            ctype = f"{ctype}; charset=utf-8"

        cache_ctrl = "no-cache, must-revalidate"
        with open(target, "rb") as fh:
            data = fh.read()
        self._send_bytes(data, ctype, HTTPStatus.OK, cache_control=cache_ctrl)


def create_server(
    host: str = "127.0.0.1",
    port: int = 8787,
    db_path: Optional[str] = None,
    public_dir: Optional[str] = None,
) -> SalmaHTTPServer:
    return SalmaHTTPServer((host, port), SalmaRequestHandler, db_path=db_path, public_dir=public_dir)


def main() -> None:
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8787"))
    httpd = create_server(host=host, port=port)
    print(f"Salma Studio server running at http://{host}:{port} (DB: {httpd.db_path})")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Salma Studio server...")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
