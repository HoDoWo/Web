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

    const data = await upstream.text();
    return new NextResponse(data, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
      },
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
