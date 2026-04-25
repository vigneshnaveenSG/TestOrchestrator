# Gemini Constitution

## Architectural Invariants
- Use a single deployable Node.js application compatible with Vercel.
- Frontend is React-based.
- Backend uses deterministic API routes with explicit schemas.
- No direct secrets persisted in client storage.
- Integration test endpoints must support dry-run validation and optional live check.

## Behavioral Rules
- Preserve high-density technical dashboard UX matching provided references.
- Treat external connectors as optional and resilient (timeouts + actionable errors).
- Keep generation features deterministic-first with AI-assisted path optional.
- API responses must be structured JSON with `ok`, `message`, and `data` where applicable.

## Data Schemas

### Dashboard Query Input
```json
{
  "sprint": "string | null",
  "dateRange": {
    "from": "YYYY-MM-DD",
    "to": "YYYY-MM-DD"
  }
}
```

### Dashboard Output
```json
{
  "ok": true,
  "data": {
    "summary": {
      "openBugs": "number",
      "testPlans": "number",
      "testCases": "number",
      "passRate": "number"
    },
    "bugsBySeverity": [{ "severity": "Blocker|Critical|Major|Minor", "count": "number" }],
    "bugsByStatus": [{ "status": "Open|InProgress|Resolved|Closed", "count": "number" }],
    "testCasesByStatus": [{ "status": "Pass|Fail|NoRun", "count": "number" }],
    "trend": [{ "date": "YYYY-MM-DD", "pass": "number", "fail": "number", "norun": "number" }]
  }
}
```

### Integration Test Input
```json
{
  "type": "llm|jira|bitbucket",
  "provider": "openai|anthropic|groq|deepseek|ollama|custom",
  "credentials": { "...": "provider-specific fields" },
  "dryRun": "boolean"
}
```

### Integration Test Output
```json
{
  "ok": "boolean",
  "message": "string",
  "data": {
    "latencyMs": "number",
    "provider": "string",
    "details": "object"
  }
}
```

### Test Plan Generate Input
```json
{
  "jiraIssueId": "string",
  "manualDescription": "string",
  "templateName": "string",
  "precision": "low|medium|high"
}
```

### Test Case Row
```json
{
  "id": "string",
  "storyId": "string",
  "steps": "string",
  "testData": "string",
  "preconditions": "string",
  "expectedResult": "string",
  "aiTool": "string",
  "status": "Pass|Fail|NoRun"
}
```

### Bug Input
```json
{
  "title": "string",
  "severity": "S1|S2|S3|S4",
  "priority": "P0|P1|P2|P3",
  "status": "Open|InProgress|Resolved|Closed",
  "environment": "Production|Staging|Local",
  "description": "string",
  "storyId": "string"
}
```

### Script Generate Input
```json
{
  "language": "typescript|javascript",
  "selectedTestCases": ["testcase-id"],
  "baseUrl": "string"
}
```

## Maintenance Log
- 2026-04-25: Constitution initialized with first-pass schemas and invariants.
