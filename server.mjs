import { createServer, createServer as createHttpsServer } from "node:https";
import { createServer as createHttpServer } from "node:http";
import { createReadStream, existsSync, statSync, readFileSync } from "node:fs";
import { extname, normalize, resolve } from "node:path";
import { Readable } from "node:stream";
import { createGzip, createDeflate, createBrotliCompress } from "node:zlib";
import serverEntry from "./dist/server/server.js";

const clientDir = resolve(process.cwd(), "dist/client");
const port = Number(process.env.PORT || 3000);
const httpsPort = Number(process.env.HTTPS_PORT || 3443);
const host = process.env.HOSTNAME || "0.0.0.0";

const sslKeyPath = resolve(process.cwd(), "ssl/key.pem");
const sslCertPath = resolve(process.cwd(), "ssl/cert.pem");
const useHttps = existsSync(sslKeyPath) && existsSync(sslCertPath);

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".webp": "image/webp"
};

const COMPRESSIBLE = [".html", ".css", ".js", ".mjs", ".json", ".svg", ".txt", ".xml", ".md"];

const STATIC_ASSETS = ["/assets/", "/fonts/", "/images/"];

function getContentType(filePath) {
  const extension = extname(filePath).toLowerCase();
  return MIME_TYPES[extension] || "application/octet-stream";
}

function shouldCompress(filePath) {
  const extension = extname(filePath).toLowerCase();
  return COMPRESSIBLE.includes(extension);
}

function isStaticAsset(pathname) {
  return STATIC_ASSETS.some(prefix => pathname.startsWith(prefix));
}

function toHeaders(nodeHeaders) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(nodeHeaders)) {
    if (typeof value === "undefined") continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }
  return headers;
}

function resolveStaticFile(pathname) {
  const decoded = decodeURIComponent(pathname);
  const normalized = normalize(decoded).replace(/^[/\\]+/, "");
  const absolutePath = resolve(clientDir, normalized);
  if (!absolutePath.startsWith(clientDir)) return null;
  if (!existsSync(absolutePath)) return null;
  const stats = statSync(absolutePath);
  if (!stats.isFile()) return null;
  return absolutePath;
}

function tryServeStatic(req, res, url) {
  if (!url.pathname || url.pathname.endsWith("/")) return false;
  const filePath = resolveStaticFile(url.pathname);
  if (!filePath) return false;

  const acceptEncoding = req.headers["accept-encoding"] || "";
  const canBr = acceptEncoding.includes("br");
  const canGzip = acceptEncoding.includes("gzip");
  const canDeflate = acceptEncoding.includes("deflate");
  const willCompress = shouldCompress(filePath) && (canBr || canGzip || canDeflate);

  res.statusCode = 200;
  res.setHeader("Content-Type", getContentType(filePath));
  
  if (isStaticAsset(url.pathname)) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else {
    res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600");
  }

  if (willCompress) {
    if (canBr) {
      res.setHeader("Content-Encoding", "br");
    } else if (canGzip) {
      res.setHeader("Content-Encoding", "gzip");
    } else if (canDeflate) {
      res.setHeader("Content-Encoding", "deflate");
    }
  }

  if (req.method === "HEAD") {
    res.end();
    return true;
  }

  const stream = createReadStream(filePath);

  if (willCompress) {
    if (canBr) {
      stream.pipe(createBrotliCompress({ quality: 4 })).pipe(res);
    } else if (canGzip) {
      stream.pipe(createGzip({ level: 6 })).pipe(res);
    } else if (canDeflate) {
      stream.pipe(createDeflate({ level: 6 })).pipe(res);
    } else {
      stream.pipe(res);
    }
  } else {
    stream.pipe(res);
  }

  return true;
}

function appendSetCookie(res, value) {
  const existing = res.getHeader("set-cookie");
  if (!existing) {
    res.setHeader("set-cookie", value);
    return;
  }
  if (Array.isArray(existing)) {
    res.setHeader("set-cookie", [...existing, value]);
    return;
  }
  res.setHeader("set-cookie", [String(existing), value]);
}

async function handleRequest(req, res) {
  try {
    const hostHeader = req.headers.host || `localhost:${port}`;
    const protocol = (req.headers["x-forwarded-proto"] || (useHttps ? "https" : "http")).toString().split(",")[0].trim();
    const url = new URL(req.url || "/", `${protocol}://${hostHeader}`);

    if (tryServeStatic(req, res, url)) return;

    const method = (req.method || "GET").toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD";
    const init = {
      method,
      headers: toHeaders(req.headers)
    };

    if (hasBody) {
      init.body = Readable.toWeb(req);
      init.duplex = "half";
    }

    const request = new Request(url, init);
    const response = await serverEntry.fetch(request);

    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") {
        appendSetCookie(res, value);
      } else {
        res.setHeader(key, value);
      }
    });

    if (method === "HEAD" || !response.body) {
      res.end();
      return;
    }

    Readable.fromWeb(response.body).pipe(res);
  } catch (error) {
    console.error("Server error:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
    }
    res.end("Internal Server Error");
  }
}

if (useHttps) {
  const httpsOptions = {
    key: readFileSync(sslKeyPath),
    cert: readFileSync(sslCertPath)
  };

  createHttpsServer(httpsOptions, handleRequest).listen(httpsPort, "0.0.0.0", () => {
    console.log(`HTTPS Server running at https://0.0.0.0:${httpsPort}`);
  });

  createHttpServer((req, res) => {
    const host = req.headers.host || `146.56.223.179:${port}`;
    const redirectUrl = `https://${host.replace(`:${port}`, `:${httpsPort}`)}${req.url}`;
    res.writeHead(301, { Location: redirectUrl });
    res.end();
  }).listen(port, "0.0.0.0", () => {
    console.log(`HTTP Server redirecting to HTTPS at http://0.0.0.0:${port}`);
  });
} else {
  createHttpServer(handleRequest).listen(port, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
}
