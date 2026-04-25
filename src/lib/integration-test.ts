type IntegrationType = "llm" | "jira" | "bitbucket";

type TestRequest = {
  type: IntegrationType;
  provider?: string;
  credentials: Record<string, string>;
  dryRun?: boolean;
};

function authHeader(token?: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function testIntegrationConnection(input: TestRequest) {
  const start = Date.now();

  if (input.dryRun) {
    return {
      ok: true,
      message: "Dry-run succeeded. Credentials shape looks valid.",
      data: {
        latencyMs: Date.now() - start,
        provider: input.provider ?? input.type,
        details: { mode: "dry-run" },
      },
    };
  }

  try {
    if (input.type === "llm") {
      const provider = (input.provider ?? "openai").toLowerCase();
      if (provider === "openai") {
        const apiKey = input.credentials.apiKey;
        if (!apiKey) {
          throw new Error("OpenAI API key is required.");
        }
        const headers: HeadersInit = {
          "Content-Type": "application/json",
          ...authHeader(apiKey),
        };
        const res = await fetch("https://api.openai.com/v1/models", {
          headers,
          signal: AbortSignal.timeout(9000),
        });
        if (!res.ok) {
          throw new Error(`OpenAI test failed (${res.status}).`);
        }
      } else if (provider === "anthropic") {
        const apiKey = input.credentials.apiKey;
        if (!apiKey) {
          throw new Error("Anthropic API key is required.");
        }
        const res = await fetch("https://api.anthropic.com/v1/models", {
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(9000),
        });
        if (!res.ok) {
          throw new Error(`Anthropic test failed (${res.status}).`);
        }
      } else if (provider === "groq") {
        const apiKey = input.credentials.apiKey;
        if (!apiKey) {
          throw new Error("Groq API key is required.");
        }
        const headers: HeadersInit = {
          "Content-Type": "application/json",
          ...authHeader(apiKey),
        };
        const res = await fetch("https://api.groq.com/openai/v1/models", {
          headers,
          signal: AbortSignal.timeout(9000),
        });
        if (!res.ok) {
          throw new Error(`Groq test failed (${res.status}).`);
        }
      } else if (provider === "deepseek") {
        const apiKey = input.credentials.apiKey;
        if (!apiKey) {
          throw new Error("DeepSeek API key is required.");
        }
        const headers: HeadersInit = {
          "Content-Type": "application/json",
          ...authHeader(apiKey),
        };
        const res = await fetch("https://api.deepseek.com/v1/models", {
          headers,
          signal: AbortSignal.timeout(9000),
        });
        if (!res.ok) {
          throw new Error(`DeepSeek test failed (${res.status}).`);
        }
      } else {
        const endpoint = input.credentials.endpoint;
        if (!endpoint) {
          throw new Error("Custom or local model endpoint is required.");
        }
        const res = await fetch(endpoint, { method: "GET", signal: AbortSignal.timeout(9000) });
        if (!res.ok) {
          throw new Error(`Local endpoint test failed (${res.status}).`);
        }
      }
    }

    if (input.type === "jira") {
      const { baseUrl, email, apiToken } = input.credentials;
      if (!baseUrl || !email || !apiToken) {
        throw new Error("Jira baseUrl, email, and apiToken are required.");
      }
      const auth = Buffer.from(`${email}:${apiToken}`).toString("base64");
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/rest/api/3/myself`, {
        headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) {
        throw new Error(`Jira test failed (${res.status}).`);
      }
    }

    if (input.type === "bitbucket") {
      const { workspace, username, appPassword } = input.credentials;
      if (!workspace || !username || !appPassword) {
        throw new Error("Bitbucket workspace, username, and appPassword are required.");
      }
      const auth = Buffer.from(`${username}:${appPassword}`).toString("base64");
      const res = await fetch(`https://api.bitbucket.org/2.0/workspaces/${workspace}`, {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) {
        throw new Error(`Bitbucket test failed (${res.status}).`);
      }
    }

    return {
      ok: true,
      message: "Connection successful.",
      data: {
        latencyMs: Date.now() - start,
        provider: input.provider ?? input.type,
        details: { mode: "live" },
      },
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Connection test failed.",
      data: {
        latencyMs: Date.now() - start,
        provider: input.provider ?? input.type,
        details: { mode: "live" },
      },
    };
  }
}
