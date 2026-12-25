import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.API_URL || "http://localhost:4000";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    const targetUrl = `${BACKEND_URL}/api/cases/analyze`;

    let upstreamRes: Response;
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      upstreamRes = await fetch(targetUrl, {
        method: "POST",
        body: formData,
      });
    } else {
      const body = await req.text();
      upstreamRes = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    }

    const data = await upstreamRes.text();
    return new NextResponse(data, {
      status: upstreamRes.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        message:
          err instanceof Error ? err.message : "Failed to reach backend API",
      },
      { status: 502 }
    );
  }
}
