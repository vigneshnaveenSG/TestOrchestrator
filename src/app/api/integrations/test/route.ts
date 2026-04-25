import { NextRequest, NextResponse } from "next/server";
import { testIntegrationConnection } from "@/lib/integration-test";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    type: "llm" | "jira" | "bitbucket";
    provider?: string;
    credentials: Record<string, string>;
    dryRun?: boolean;
  };

  const result = await testIntegrationConnection(body);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
