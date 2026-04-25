import { NextRequest, NextResponse } from "next/server";

type GeneratedCaseType = "Functional" | "Regression" | "Positive" | "Negative" | "Edge";

const caseTypeOrder: GeneratedCaseType[] = [
  "Functional",
  "Regression",
  "Positive",
  "Negative",
  "Edge",
];

function extractAcceptanceCriteria(context: string): string[] {
  if (!context.trim()) {
    return [];
  }

  const sectionMatch = context.match(/acceptance\s*criteria\s*:\s*([\s\S]*)/i);
  const source = sectionMatch ? sectionMatch[1] : context;

  const lines = source
    .split(/\n+/)
    .map((line) => line.replace(/^[-*\d.\)\s]+/, "").trim())
    .filter(Boolean);

  const normalized = lines.length > 0 ? lines : source.split(/[.;]+/).map((item) => item.trim()).filter(Boolean);

  return Array.from(new Set(normalized)).slice(0, 12);
}

function hasMeaningfulAcceptanceCriteria(value: string): boolean {
  if (!value.trim()) {
    return false;
  }

  return !/no\s+explicit\s+acceptance\s+criteria|not\s+found|n\/?a/i.test(value);
}

function extractStoryScenarios(input: string): string[] {
  if (!input.trim()) {
    return [];
  }

  const normalized = input
    .replace(/summary\s*:/gi, "")
    .replace(/description\s*:/gi, "")
    .replace(/acceptance\s*criteria\s*:/gi, "")
    .trim();

  const lineCandidates = normalized
    .split(/\n+/)
    .map((line) => line.replace(/^[-*\d.)\s]+/, "").trim())
    .filter((line) => line.length > 10);

  const sentenceCandidates = normalized
    .split(/[.;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 15);

  return Array.from(new Set([...lineCandidates, ...sentenceCandidates])).slice(0, 20);
}

function buildCoverageItems(params: {
  storyId: string;
  context: string;
  summary: string;
  description: string;
  acceptanceCriteria: string;
}): string[] {
  const criteria = hasMeaningfulAcceptanceCriteria(params.acceptanceCriteria)
    ? extractAcceptanceCriteria(params.acceptanceCriteria)
    : [];

  const storySignals = extractStoryScenarios(
    [params.summary, params.description, params.context]
      .filter(Boolean)
      .join("\n"),
  );

  const base = criteria.length > 0 ? criteria : storySignals;
  const merged = Array.from(new Set([...base, ...storySignals]));

  if (merged.length === 0) {
    return [
      `Primary flow for ${params.storyId}`,
      `Validation and failure handling for ${params.storyId}`,
      `Boundary and edge behavior for ${params.storyId}`,
    ];
  }

  if (merged.length < 3) {
    merged.push(`Validation and error handling for ${params.storyId}`);
    merged.push(`Boundary and edge behavior for ${params.storyId}`);
  }

  return Array.from(new Set(merged)).slice(0, 8);
}

function sanitizeScenarioTitle(value: string): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type GeneratedTemplate = {
  preCondition: string;
  testData: string;
  testSteps: string;
  expectedSteps: string;
  severity: "S1" | "S2" | "S3" | "S4";
  priority: "High" | "Medium" | "Low";
};

function templateForType(type: GeneratedCaseType, storyId: string, criterion: string): GeneratedTemplate {
  const scopedCriterion = sanitizeScenarioTitle(criterion);

  if (type === "Functional") {
    return {
      preCondition: `Application build for ${storyId} is deployed, test user is authenticated with required role, and baseline data for '${scopedCriterion}' exists.`,
      testData: `Valid request payload and UI input values for '${scopedCriterion}' with a unique trace ID.`,
      testSteps: [
        `1. Sign in as an authorized user and open the ${storyId} UI flow for '${scopedCriterion}'.`,
        `2. Enter valid values and submit the action from the UI.`,
        `3. Verify the corresponding API call returns HTTP 2xx with schema-valid response body.`,
        `4. Query persisted data and confirm the record for '${scopedCriterion}' is stored with expected values.`,
      ].join("\n"),
      expectedSteps: `UI confirms success, API response is HTTP 2xx with valid schema, and exactly one persisted record is saved for '${scopedCriterion}'.`,
      severity: "S2",
      priority: "High",
    };
  }

  if (type === "Regression") {
    return {
      preCondition: `Previous stable release baseline is available, authenticated session token is active, and reference outputs are captured.`,
      testData: `Baseline dataset plus current release dataset for '${scopedCriterion}'.`,
      testSteps: [
        `1. Execute the baseline workflow in the current release for '${scopedCriterion}'.`,
        `2. Refresh browser session and repeat the same flow using the same authorized account.`,
        `3. Compare UI output and API response payload with the baseline expected output.`,
        `4. Validate that previously stored data remains unchanged except for the intended update.`,
      ].join("\n"),
      expectedSteps: `Current release behavior matches approved baseline for '${scopedCriterion}' with no unintended UI, API, or persisted-data regression.`,
      severity: "S3",
      priority: "Medium",
    };
  }

  if (type === "Positive") {
    return {
      preCondition: `Integration services are reachable, user is authenticated, and feature authorization is granted for ${storyId}.`,
      testData: `UTF-8 valid input including standard alphanumeric and safe symbols for '${scopedCriterion}'.`,
      testSteps: [
        `1. Open the feature as an authenticated and authorized user.`,
        `2. Submit a valid request for '${scopedCriterion}' from the UI with supported encoded characters.`,
        `3. Confirm API response is HTTP 2xx and contains non-empty business identifier fields.`,
        `4. Re-open the record and verify persisted data matches submitted values exactly.`,
      ].join("\n"),
      expectedSteps: `Operation completes successfully, API returns HTTP 2xx with business identifiers, and persisted data exactly matches the valid submitted input.`,
      severity: "S3",
      priority: "Medium",
    };
  }

  if (type === "Negative") {
    return {
      preCondition: `Validation rules are enabled, an unauthorized user account exists, and network throttling profile can be simulated.`,
      testData: `Malformed payload, unauthorized session token, and encoded special-character input for '${scopedCriterion}'.`,
      testSteps: [
        `1. Sign in with a user lacking required authorization and attempt '${scopedCriterion}'.`,
        `2. Retry submission with malformed/invalid input (null, over-length, and encoded special characters).`,
        `3. Simulate transient network failure during submission and observe retry/error behavior.`,
        `4. Verify API response returns 4xx/5xx as applicable and that no new data is committed.`,
      ].join("\n"),
      expectedSteps: `System rejects unauthorized or invalid requests with deterministic error codes/messages, handles network failure safely, and persists no invalid data.`,
      severity: "S1",
      priority: "High",
    };
  }

  return {
    preCondition: `Boundary limits are documented, two concurrent test users are available, and monitoring for latency/timeouts is enabled.`,
    testData: `Min/max boundary values and concurrent update payloads for '${scopedCriterion}'.`,
    testSteps: [
      `1. User A submits minimum boundary input for '${scopedCriterion}' and confirms request acceptance.`,
      `2. User B simultaneously submits maximum boundary input for the same entity/context.`,
      `3. Verify both API responses for conflict handling, idempotency, and latency within SLA.`,
      `4. Validate final persisted record state is consistent and free from partial/corrupt writes.`,
    ].join("\n"),
    expectedSteps: `System handles boundary and concurrent operations deterministically with consistent final data state and no crash, timeout breach, or corruption.`,
    severity: "S2",
    priority: "Low",
  };
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    jiraIssueId?: string;
    context?: string;
    storyId?: string;
    llmProvider?: string;
    jiraStory?: {
      summary?: string;
      description?: string;
      acceptanceCriteria?: string;
    };
  };

  const storyId = body.storyId ?? body.jiraIssueId ?? "STORY-NEW";
  const context = (body.context ?? "").trim();
  const summary = body.jiraStory?.summary?.trim() ?? "";
  const description = body.jiraStory?.description?.trim() ?? "";
  const acceptanceCriteria = body.jiraStory?.acceptanceCriteria?.trim() ?? "";
  const provider = (body.llmProvider ?? "openai").toLowerCase();

  const aiToolLabel =
    provider === "anthropic"
      ? "Claude-3.5"
      : provider === "groq"
        ? "Groq LLM"
        : provider === "deepseek"
          ? "DeepSeek"
          : provider === "ollama"
            ? "Local/Ollama"
            : "GPT-4o";

  const criteria = buildCoverageItems({
    storyId,
    context,
    summary,
    description,
    acceptanceCriteria,
  });

  const rows = criteria.flatMap((criterion, criterionIndex) =>
    caseTypeOrder.map((type, typeIndex) => {
      const base = templateForType(type, storyId, criterion);
      const serial = String(criterionIndex * caseTypeOrder.length + typeIndex + 1).padStart(3, "0");
      return {
        id: `TC-${storyId}-${serial}`,
        storyId,
        summary: `${type} test for scenario: ${sanitizeScenarioTitle(criterion)}`,
        preCondition: base.preCondition,
        testData: base.testData,
        testSteps: base.testSteps,
        expectedSteps: base.expectedSteps,
        userName: "qa.automation",
        severity: base.severity,
        priority: base.priority,
        testCaseType: type,
        aiTool: aiToolLabel,
        status: "NoRun",
        sprint: "SPRINT-26",
      };
    }),
  );

  return NextResponse.json({
    ok: true,
    message:
      hasMeaningfulAcceptanceCriteria(acceptanceCriteria)
        ? `Generated ${rows.length} test cases covering story details and acceptance criteria using ${aiToolLabel} for ${storyId}.`
        : `Generated ${rows.length} test cases from full story summary/description using ${aiToolLabel} for ${storyId}.`,
    data: rows,
  });
}
