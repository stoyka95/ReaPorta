import { NextResponse } from "next/server";
import { z } from "zod";
import { valuateListingById } from "@/db/queries/valuation";

const uuidSchema = z.string().uuid();

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Neplatné ID inzerátu." }, { status: 400 });
  }

  const valuation = await valuateListingById(parsed.data, { allowNetworkPoi: true });
  if (!valuation) {
    return NextResponse.json({ available: false }, { status: 200 });
  }

  return NextResponse.json(valuation, {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=3600",
    },
  });
}
