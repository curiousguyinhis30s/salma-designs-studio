"""
Salma Studio — Zero-Dependency ThreadingHTTPServer Backend & Static File Server.
Default port: 8787 (override with PORT env var).
"""
from __future__ import annotations

import base64
import datetime
import hashlib
import hmac
import json
import mimetypes
import os
import posixpath
import threading
import time
import urllib.error
import urllib.request
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, List, Optional, Tuple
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
        generated_dir: Optional[str] = None,
        require_auth: Optional[bool] = None,
    ) -> None:
        self.db_path = db_path or os.environ.get("SALMA_DB_PATH") or db.DEFAULT_DB_PATH
        self.public_dir = public_dir or PUBLIC_DIR
        self.generated_dir = (
            generated_dir
            or os.environ.get("SALMA_GENERATED_DIR")
            or os.path.join(self.public_dir, "images", "generated")
        )
        if require_auth is None:
            self.require_auth = os.environ.get("SALMA_REQUIRE_AUTH", "0") == "1"
        else:
            self.require_auth = bool(require_auth)
        db.init_db(self.db_path)
        self.session_secret = db.get_or_create_session_secret(self.db_path)
        self._pin_failures: Dict[str, List[float]] = {}
        self._pin_lock = threading.Lock()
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

    @property
    def generated_dir(self) -> str:
        return getattr(
            self.server,
            "generated_dir",
            os.path.join(self.public_dir, "images", "generated"),
        )

    @property
    def require_auth(self) -> bool:
        return bool(getattr(self.server, "require_auth", False))

    def _client_ip(self) -> str:
        hdr = str(self.headers.get("X-Real-IP") or "").strip()
        if hdr:
            return hdr.split(",")[0].strip()
        return str(self.client_address[0]) if self.client_address else "unknown"

    def _sign_session(self, exp: int) -> str:
        secret = str(getattr(self.server, "session_secret", "") or "").encode("utf-8")
        msg = f"salma_studio:{exp}".encode("utf-8")
        sig = hmac.new(secret, msg, hashlib.sha256).hexdigest()
        return f"{exp}.{sig}"

    def _is_studio_authed(self) -> bool:
        raw_cookie = self.headers.get("Cookie") or ""
        if not raw_cookie:
            return False
        cookie: SimpleCookie = SimpleCookie()
        try:
            cookie.load(raw_cookie)
        except Exception:
            return False
        morsel = cookie.get("salma_studio_sess")
        if not morsel or not morsel.value or "." not in morsel.value:
            return False
        exp_str, sig = morsel.value.split(".", 1)
        try:
            exp = int(exp_str)
        except ValueError:
            return False
        if exp <= int(time.time()):
            return False
        expected = self._sign_session(exp).split(".", 1)[1]
        return hmac.compare_digest(sig, expected)

    def _session_cookie_header(self, clear: bool = False) -> str:
        is_https = str(self.headers.get("X-Forwarded-Proto") or "").lower() == "https"
        sec = "; Secure" if is_https else ""
        if clear:
            return f"salma_studio_sess=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0{sec}"
        max_age = 30 * 24 * 3600
        exp = int(time.time()) + max_age
        val = self._sign_session(exp)
        return f"salma_studio_sess={val}; HttpOnly; SameSite=Lax; Path=/; Max-Age={max_age}{sec}"

    def _check_pin_rate_limit(self) -> bool:
        ip = self._client_ip()
        now = time.time()
        window = 300.0
        with self.server._pin_lock:  # type: ignore[attr-defined]
            attempts = [t for t in self.server._pin_failures.get(ip, []) if now - t < window]  # type: ignore[attr-defined]
            self.server._pin_failures[ip] = attempts  # type: ignore[attr-defined]
            return len(attempts) < 10

    def _record_pin_failure(self) -> None:
        ip = self._client_ip()
        now = time.time()
        with self.server._pin_lock:  # type: ignore[attr-defined]
            self.server._pin_failures.setdefault(ip, []).append(now)  # type: ignore[attr-defined]

    def _clear_pin_failures(self) -> None:
        ip = self._client_ip()
        with self.server._pin_lock:  # type: ignore[attr-defined]
            self.server._pin_failures.pop(ip, None)  # type: ignore[attr-defined]

    def _require_studio_auth(self) -> bool:
        if not self.require_auth:
            return True
        if self._is_studio_authed():
            return True
        self._send_json({"error": "Studio PIN required", "auth_required": True}, HTTPStatus.UNAUTHORIZED)
        return False

    def _has_raw_traversal(self) -> bool:
        raw_path = (self.path or "").split("?", 1)[0].lower()
        return ".." in raw_path or "%2e%2e" in raw_path or "%2e." in raw_path or ".%2e" in raw_path or "\\" in raw_path or "%5c" in raw_path

    # ------------------------------------------------------------------
    # Response helpers
    # ------------------------------------------------------------------
    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def _send_json(
        self,
        payload: Any,
        status: int = HTTPStatus.OK,
        extra_headers: Optional[List[Tuple[str, str]]] = None,
    ) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for hk, hv in extra_headers:
                self.send_header(hk, hv)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        if self.command != "HEAD":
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
        if self.command != "HEAD":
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

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        try:
            if self._has_raw_traversal():
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
            path = unquote(urlparse(self.path).path)
            if path.startswith("/api/"):
                self._handle_api_get(path)
            else:
                self._handle_static(path)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_POST(self) -> None:
        try:
            if self._has_raw_traversal():
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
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
            if self._has_raw_traversal():
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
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
            if self._has_raw_traversal():
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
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
        if p == "/api/auth/status":
            pub = db.get_public_settings(self.db_path)
            self._send_json({
                "authenticated": (not self.require_auth) or self._is_studio_authed(),
                "auth_required": self.require_auth,
                "studio_pin_len": pub.get("studio_pin_len", 4),
                "studio_pin_is_default": pub.get("studio_pin_is_default", True),
            })
            return
        if p == "/api/store/bootstrap":
            self._send_json(db.get_store_bootstrap(self.db_path))
            return
        if p == "/api/settings":
            self._send_json(db.get_public_settings(self.db_path))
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
        if p.startswith("/api/orders/") and p != "/api/orders/export.csv":
            oid = p.split("/")[-1]
            item = db.get_order(oid, self.db_path)
            if not item:
                self._send_json({"error": "Order not found"}, HTTPStatus.NOT_FOUND)
                return
            self._send_json(item)
            return

        # Studio-only GET endpoints below require verified PIN session when SALMA_REQUIRE_AUTH=1
        if not self._require_studio_auth():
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
            if not self._check_pin_rate_limit():
                self._send_json({"ok": False, "error": "Too many PIN tries. Wait 5 minutes."}, HTTPStatus.TOO_MANY_REQUESTS)
                return
            settings = db.get_settings(self.db_path)
            expected_pin = str(settings.get("studio_pin") or "1234").strip()
            given_pin = str(body.get("pin") or "").strip()
            if hmac.compare_digest(given_pin, expected_pin):
                self._clear_pin_failures()
                self._send_json(
                    {"ok": True},
                    HTTPStatus.OK,
                    extra_headers=[("Set-Cookie", self._session_cookie_header(clear=False))],
                )
            else:
                self._record_pin_failure()
                self._send_json({"ok": False, "error": "Wrong Studio PIN"}, HTTPStatus.UNAUTHORIZED)
            return
        if p == "/api/auth/logout":
            self._send_json(
                {"ok": True},
                HTTPStatus.OK,
                extra_headers=[("Set-Cookie", self._session_cookie_header(clear=True))],
            )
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

        # Studio-only POST endpoints below require verified PIN session when SALMA_REQUIRE_AUTH=1
        if not self._require_studio_auth():
            return

        if p == "/api/backup/restore":
            res = db.restore_json_snapshot(body, self.db_path)
            self._send_json(res)
            return
        if p == "/api/products":
            created = db.create_product(body, self.db_path)
            self._send_json(created, HTTPStatus.CREATED)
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
        if not self._require_studio_auth():
            return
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
        if not self._require_studio_auth():
            return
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

        gen_dir = self.generated_dir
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
        # Phase 2 B2B/D2C Proposal route (archived cleanly inside handoff/)
        if path in ("/proposal", "/proposal/"):
            proposal_root = os.path.realpath(os.path.join(BASE_DIR, "handoff", "proposal"))
            proposal_target = os.path.realpath(os.path.join(proposal_root, "atelier_business_proposal.html"))
            if not proposal_target.startswith(proposal_root + os.sep) or not os.path.isfile(proposal_target):
                self._send_json({"error": "Proposal not found"}, HTTPStatus.NOT_FOUND)
                return
            with open(proposal_target, "rb") as fh:
                data = fh.read()
            self._send_bytes(data, "text/html; charset=utf-8", HTTPStatus.OK, cache_control="no-cache, must-revalidate")
            return

        # Persistent AI-generated images (survive immutable atomic release swaps)
        if path.startswith("/images/generated/"):
            gen_rel = posixpath.normpath(path[len("/images/generated/"):]).lstrip("/")
            gen_root = os.path.realpath(self.generated_dir)
            gen_target = os.path.realpath(os.path.join(gen_root, gen_rel))
            if not gen_target.startswith(gen_root + os.sep):
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
            if not os.path.isfile(gen_target):
                self._send_json({"error": f"File not found: {path}"}, HTTPStatus.NOT_FOUND)
                return
            ctype, _ = mimetypes.guess_type(gen_target)
            with open(gen_target, "rb") as fh:
                data = fh.read()
            self._send_bytes(data, ctype or "image/png", HTTPStatus.OK, cache_control="public, max-age=86400")
            return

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

        cache_ctrl = "public, max-age=86400" if path.startswith("/images/") else "no-cache, must-revalidate"
        with open(target, "rb") as fh:
            data = fh.read()
        self._send_bytes(data, ctype, HTTPStatus.OK, cache_control=cache_ctrl)


def create_server(
    host: str = "127.0.0.1",
    port: int = 8787,
    db_path: Optional[str] = None,
    public_dir: Optional[str] = None,
    generated_dir: Optional[str] = None,
    require_auth: Optional[bool] = None,
) -> SalmaHTTPServer:
    return SalmaHTTPServer(
        (host, port),
        SalmaRequestHandler,
        db_path=db_path,
        public_dir=public_dir,
        generated_dir=generated_dir,
        require_auth=require_auth,
    )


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
