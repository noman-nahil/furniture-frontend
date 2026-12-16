// POST /api/revalidate/hero-slides
//
// Admin hero-slide edits go straight from the browser to the Express API,
// so Next.js never sees them. The admin pages call this right after each
// successful save so the home page shows the change immediately instead of
// after the 5-minute cache window.
//
// Callers: this app's own /admin and /manager pages (same origin), and the
// separate back office (../office), which is another origin — allowed via
// BACKOFFICE_ORIGIN (comma-separated; defaults to http://localhost:3001
// outside production).
//
// Staff only: the caller's access token is verified locally with
// JWT_SECRET, exactly like middleware.ts does for /admin and /manager.
import { revalidatePath, revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { HERO_SLIDES_TAG } from "@/lib/heroSlides";
import { verifyAccessToken } from "@/lib/verifyAccessToken";

const STAFF_ROLES = new Set(["admin", "manager"]);

function allowedOrigins(): Set<string> {
  const configured = process.env.BACKOFFICE_ORIGIN?.trim();
  const list = configured
    ? configured.split(",")
    : process.env.NODE_ENV === "production"
      ? []
      : ["http://localhost:3001"];
  return new Set(list.map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean));
}

/** CORS headers for an allowed cross-origin caller; none otherwise. */
function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

export function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

async function readAccessToken(req: NextRequest): Promise<string | null> {
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice("Bearer ".length).trim() || null;
  return (await cookies()).get("accessToken")?.value ?? null;
}

export async function POST(req: NextRequest) {
  const headers = corsHeaders(req);
  const token = await readAccessToken(req);
  const payload = token ? await verifyAccessToken(token) : null;

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  }
  if (!STAFF_ROLES.has(payload.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers });
  }

  revalidateTag(HERO_SLIDES_TAG);
  revalidatePath("/");
  revalidatePath("/api/hero-slides");

  return NextResponse.json({ revalidated: true }, { headers });
}
