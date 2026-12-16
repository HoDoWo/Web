import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.HODOWO_BACKEND_URL?.replace(/\/+$/, "") || "http://localhost:8000";

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  // Only /api/sellers/... on the backend: a "..", "." or an encoded slash in a segment
  // could otherwise walk to other backend routes through this proxy.
  if (path.some((segment) => segment === ".." || segment === "." || segment.includes("/") || segment.includes("\\"))) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  const subPath = path.map(encodeURIComponent).join("/");
  const search = req.nextUrl.search || "";
  const targetUrl = `${BACKEND_URL}/api/sellers/${subPath}${search}`;

  const headers: Record<string, string> = {};
  const contentType = req.headers.get("content-type");
  if (contentType) {
    headers["content-type"] = contentType;
  }
  const auth = req.headers.get("authorization");
  if (auth) {
    headers["authorization"] = auth;
  }

  let body: string | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    body = await req.text();
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });

    const contentType = upstream.headers.get("content-type") || "application/json";
    const isText =
      contentType.includes("json") ||
      contentType.startsWith("text/") ||
      contentType.includes("xml");
    const payload: BodyInit = isText
      ? await upstream.text()
      : await upstream.arrayBuffer();
    const responseHeaders: Record<string, string> = { "content-type": contentType };
    const disposition = upstream.headers.get("content-disposition");
    if (disposition) responseHeaders["content-disposition"] = disposition;
    return new NextResponse(payload, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    // The backend address and the network error stay in the server log, not in the answer.
    console.error("Seller API proxy: backend unreachable", err);
    return NextResponse.json({ detail: "Backend service unavailable" }, { status: 503 });
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}
