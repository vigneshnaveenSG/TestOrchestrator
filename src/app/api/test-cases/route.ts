import { NextRequest, NextResponse } from "next/server";
import { addTestCase, listTestCases, removeTestCasesByStory } from "@/lib/store";
import type { Priority, Severity, TestStatus } from "@/lib/types";

export async function GET(request: NextRequest) {
  const sprint = request.nextUrl.searchParams.get("sprint") ?? undefined;
  return NextResponse.json({ ok: true, data: listTestCases(sprint) });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Record<string, string>;

  const created = addTestCase({
    id: body.id ?? `TC-${Math.floor(Math.random() * 100000)}`,
    storyId: body.storyId ?? "STORY-NEW",
    summary: body.summary ?? "Generated Test Case",
    preCondition: body.preCondition ?? "N/A",
    testData: body.testData ?? "N/A",
    testSteps: body.testSteps ?? "Step details are required.",
    expectedSteps: body.expectedSteps ?? "System behaves as expected.",
    userName: body.userName ?? "QA_USER",
    severity: (body.severity as Severity) ?? "S3",
    priority: (body.priority as Priority) ?? "P2",
    testCaseType:
      (body.testCaseType as "Functional" | "Regression" | "Positive" | "Negative" | "Edge") ??
      "Functional",
    aiTool: body.aiTool ?? "GPT-4o",
    status: (body.status as TestStatus) ?? "NoRun",
    sprint: body.sprint ?? "SPRINT-26",
  });

  return NextResponse.json({ ok: true, message: "Test case created.", data: created });
}

export async function DELETE(request: NextRequest) {
  const storyId = request.nextUrl.searchParams.get("storyId")?.trim();

  if (!storyId) {
    return NextResponse.json({ ok: false, message: "storyId is required." }, { status: 400 });
  }

  const removed = removeTestCasesByStory(storyId);
  return NextResponse.json({
    ok: true,
    message: removed > 0 ? `Cleared ${removed} test cases for ${storyId}.` : `No test cases found for ${storyId}.`,
    data: { removed },
  });
}
