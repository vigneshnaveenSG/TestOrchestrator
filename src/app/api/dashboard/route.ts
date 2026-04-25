import { NextRequest, NextResponse } from "next/server";
import { getDashboard } from "@/lib/store";

export async function GET(request: NextRequest) {
  const sprint = request.nextUrl.searchParams.get("sprint") ?? undefined;
  const from = request.nextUrl.searchParams.get("from") ?? undefined;
  const to = request.nextUrl.searchParams.get("to") ?? undefined;

  return NextResponse.json({
    ok: true,
    message: "Dashboard data fetched successfully.",
    data: getDashboard(sprint, from, to),
  });
}
