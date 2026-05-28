import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_BOARDS, DEFAULT_KEYWORDS } from "./providers.js";
import { clearRoles, createManualRole, listGatherRuns, listRoles, updateRoleStatus } from "./db.js";
import { runGather } from "./gatherer.js";

const PORT = Number(process.env.PORT || process.env.ROLESCOUT_API_PORT || 8787);
const HOST = process.env.ROLESCOUT_HOST || (process.env.PORT ? "0.0.0.0" : "127.0.0.1");
const ROOT_DIR = normalize(join(fileURLToPath(new URL(".", import.meta.url)), ".."));
const DIST_DIR = join(ROOT_DIR, "dist");

const server = createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      send(res, 204, "");
      return;
    }

    const url = new URL(req.url || "/", `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/api/health") {
      sendJson(res, 200, { ok: true, boards: DEFAULT_BOARDS.length, storage: "sqlite" });
      return;
    }

    if (!isAuthorized(req)) {
      sendUnauthorized(res);
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/boards") {
      sendJson(res, 200, { boards: DEFAULT_BOARDS, keywords: DEFAULT_KEYWORDS });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/roles") {
      sendJson(res, 200, { roles: listRoles() });
      return;
    }

    if (req.method === "DELETE" && url.pathname === "/api/roles") {
      clearRoles();
      sendJson(res, 200, { ok: true, roles: [] });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/roles/manual") {
      const body = await readJson(req);
      const role = createManualRole({
        id: `manual-${Date.now()}`,
        title: body.title,
        company: body.company,
        source: body.source || "Manual",
        url: body.url || "#",
        description: body.description || "",
        status: "Packet Ready",
        fitLane: "Manual intake",
        lastTouch: "Today",
        isReal: true,
      });
      sendJson(res, 201, { role, roles: listRoles() });
      return;
    }

    if (req.method === "PATCH" && url.pathname.startsWith("/api/roles/") && url.pathname.endsWith("/status")) {
      const id = decodeURIComponent(url.pathname.replace("/api/roles/", "").replace("/status", ""));
      const body = await readJson(req);
      const role = updateRoleStatus(id, body.status, body.reason);
      if (!role) {
        sendJson(res, 404, { error: "Role not found" });
        return;
      }
      sendJson(res, 200, { role, roles: listRoles() });
      return;
    }

    if (req.method === "POST" && (url.pathname === "/api/gather/run" || url.pathname === "/api/discover")) {
      const body = await readJson(req);
      const result = await runGather(body);
      sendJson(res, 200, {
        ...result,
        scannedBoards: result.run.scannedBoards,
        importedBoards: result.run.importedBoards,
      });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/gather/runs") {
      sendJson(res, 200, { runs: listGatherRuns(Number(url.searchParams.get("limit") || 20)) });
      return;
    }

    if (req.method === "GET") {
      await serveStatic(url.pathname, res);
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    sendJson(res, error.statusCode || 500, { error: error instanceof Error ? error.message : String(error) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`RoleScout listening on http://${HOST}:${PORT}`);
});

function isAuthorized(req) {
  const expected = process.env.ROLESCOUT_BASIC_AUTH;
  if (!expected) return true;
  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme !== "Basic" || !encoded) return false;
  return Buffer.from(encoded, "base64").toString("utf8") === expected;
}

function sendUnauthorized(res) {
  res.writeHead(401, {
    "www-authenticate": 'Basic realm="RoleScout"',
    "cache-control": "no-store",
  });
  res.end("Authentication required");
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, payload) {
  send(res, status, JSON.stringify(payload), "application/json");
}

function send(res, status, body, contentType = "text/plain") {
  res.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type",
  });
  res.end(body);
}

async function serveStatic(pathname, res) {
  const cleanPath = pathname === "/" ? "/index.html" : pathname;
  const requested = normalize(join(DIST_DIR, cleanPath));
  const safePath = requested.startsWith(DIST_DIR) ? requested : join(DIST_DIR, "index.html");
  const filePath = existsSync(safePath) ? safePath : join(DIST_DIR, "index.html");

  try {
    const body = await readFile(filePath);
    send(res, 200, body, contentTypeFor(filePath));
  } catch {
    sendJson(res, 404, { error: "Build output not found. Run npm run build first." });
  }
}

function contentTypeFor(filePath) {
  const ext = extname(filePath);
  if (ext === ".html") return "text/html; charset=utf-8";
  if (ext === ".js") return "text/javascript; charset=utf-8";
  if (ext === ".css") return "text/css; charset=utf-8";
  if (ext === ".svg") return "image/svg+xml";
  if (ext === ".png") return "image/png";
  if (ext === ".json") return "application/json";
  return "application/octet-stream";
}
