// GET /api/hero-slides — the live hero slides, same query as the home page
// (active, within startsAt/endsAt, sorted by order, max 8).
import { NextResponse } from "next/server";
import { getHeroSlides } from "@/lib/heroSlides";

// Must be a literal for Next's static analysis; matches
// HERO_SLIDES_REVALIDATE_SECONDS. Admin edits clear it sooner via
// POST /api/revalidate/hero-slides.
export const revalidate = 300;

export async function GET() {
  const slides = await getHeroSlides();

  if (slides === null) {
    return NextResponse.json(
      { slides: [], error: "Hero slides are temporarily unavailable." },
      { status: 502 },
    );
  }

  return NextResponse.json({ slides });
}
