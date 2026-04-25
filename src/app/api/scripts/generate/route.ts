import { NextRequest, NextResponse } from "next/server";

type Input = {
  language?: "typescript" | "javascript";
  selectedTestCases?: Array<{ id: string; summary: string }>;
  baseUrl?: string;
};

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Input;
  const language = body.language ?? "typescript";
  const cases = body.selectedTestCases ?? [];
  const baseUrl = body.baseUrl ?? "https://app.example.com";
  const ext = language === "typescript" ? "ts" : "js";

  const script = `import { test, expect } from "@playwright/test";\n\nconst BASE_URL = process.env.BASE_URL ?? "${baseUrl}";\n\n${cases
    .map(
      (item) =>
        `test("${item.id}: ${item.summary}", async ({ page }) => {\n  await page.goto(BASE_URL);\n  await expect(page).toHaveURL(/.*/);\n});`,
    )
    .join("\n\n") ||
    `test("sample smoke", async ({ page }) => {\n  await page.goto(BASE_URL);\n  await expect(page).toHaveTitle(/.*/);\n});`}
`;

  return NextResponse.json({
    ok: true,
    message: "Playwright script generated.",
    data: {
      fileName: `generated.spec.${ext}`,
      language,
      script,
    },
  });
}
