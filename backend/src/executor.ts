import mongoose from 'mongoose'
import vm from 'node:vm'
import { BrevoClient } from '@getbrevo/brevo'
import { Client as NotionClient } from '@notionhq/client'

export interface WorkflowNode {
    id: string;
    type: string;
    data: {
        label: string;
        config?: Record<string, string>;
    };
}

export interface WorkflowEdge {
    id?: string;
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
}

export interface NodeExecutionResult {
    nodeId: string;
    label: string;
    status: "success" | "failed" | "skipped";
    output?: unknown;
    error?: string;
}

export interface WorkflowExecutionResult {
    success: boolean;
    nodeResults: Record<string, NodeExecutionResult>;
    executionOrder: string[];
    finalOutput: unknown;
}

export type ExecutionProgressEvent =
    | { type: "node_start"; nodeId: string; label: string }
    | { type: "node_success"; nodeId: string; label: string; output: unknown }
    | { type: "node_skipped"; nodeId: string; label: string }
    | { type: "node_error"; nodeId: string; label: string; error: string }
    | { type: "done"; result: WorkflowExecutionResult };

type AbortSignalLike = unknown;

type AbortControllerLike = {
    signal: AbortSignalLike;
    abort: () => void;
};

type FetchResponseLike = {
    ok: boolean;
    status: number;
    statusText: string;
    text: () => Promise<string>;
};

type FetchLike = (
    url: string,
    init?: {
        method?: string;
        headers?: Record<string, string>;
        body?: string;
        signal?: AbortSignalLike;
    }
) => Promise<FetchResponseLike>;

type GlobalRuntime = {
    fetch?: FetchLike;
    AbortController?: new () => AbortControllerLike;
    setTimeout?: (cb: () => void, ms: number) => unknown;
    clearTimeout?: (id: unknown) => void;
};

async function fetchWithTimeout(
    url: string,
    init: { method?: string; headers?: Record<string, string>; body?: string },
    timeoutMs: number
): Promise<FetchResponseLike> {
    const rt = globalThis as unknown as GlobalRuntime;
    if (!rt.fetch) {
        throw new Error("Global fetch is not available in this Node runtime (requires Node 18+).");
    }

    const controller = rt.AbortController ? new rt.AbortController() : undefined;
    const timer =
        controller && rt.setTimeout
            ? rt.setTimeout(() => controller.abort(), timeoutMs)
            : undefined;

    try {
        return await rt.fetch(url, {
            ...init,
            ...(controller ? { signal: controller.signal } : {}),
        });
    } catch (err: unknown) {
        const e = err as { name?: string; message?: string; cause?: { code?: string; message?: string } };
        if (e?.name === "AbortError") {
            throw new Error(`Request to ${url} timed out after ${timeoutMs}ms.`);
        }
        const causeCode = e?.cause?.code ? `[${e.cause.code}] ` : "";
        const causeMsg = e?.cause?.message ? `: ${e.cause.message}` : "";
        throw new Error(`HTTP request to ${url} failed ${causeCode}(${e?.message || "network error"}${causeMsg})`);
    } finally {
        if (timer !== undefined && rt.clearTimeout) {
            rt.clearTimeout(timer);
        }
    }
}

function getNestedValue(obj: unknown, path: string): unknown {
    const parts = path.split(".").filter(Boolean);
    let current: unknown = obj;
    for (const part of parts) {
        if (current && typeof current === "object" && part in current) {
            current = (current as Record<string, unknown>)[part];
        } else {
            return undefined;
        }
    }
    return current;
}

function unwrapWorkflowPayload(val: unknown): unknown {
    if (val === null || val === undefined) return val;
    if (typeof val === "object") {
        const obj = val as Record<string, unknown>;
        // If it's a condition or comparison wrapper node (If / Else, Compare Values, Check Empty)
        if (obj["branch"] !== undefined && (obj["condition"] !== undefined || obj["result"] !== undefined)) {
            if (obj["data"] !== undefined) return unwrapWorkflowPayload(obj["data"]);
            if (obj["actualValue"] !== undefined) return unwrapWorkflowPayload(obj["actualValue"]);
        }
    }
    return val;
}

function interpolateTemplate(template: string, prevOutput: unknown): string {
    if (!template) return "";
    const unwrapped = unwrapWorkflowPayload(prevOutput);
    return template.replace(/\{\{\s*([^}]+)\s*\}\}/g, (_match, rawKey: string) => {
        const key = rawKey.trim();
        if (key === "input" || key === "prev") {
            return extractReadableText(unwrapped);
        }
        const normalizedKey = key.startsWith("prev.") ? key.slice(5) : key;
        if (typeof unwrapped === "string" && (normalizedKey === "reply" || key === "reply")) {
            return unwrapped;
        }
        const val = getNestedValue(unwrapped, normalizedKey);
        if (val === undefined) return "";
        return extractReadableText(val);
    });
}

function extractReadableText(prevOutput: unknown): string {
    if (prevOutput === null || prevOutput === undefined) return "";
    const unwrapped = unwrapWorkflowPayload(prevOutput);
    if (typeof unwrapped === "string") return unwrapped;
    if (typeof unwrapped === "object") {
        const obj = unwrapped as Record<string, unknown>;
        if (typeof obj["reply"] === "string") return obj["reply"];
        if (typeof obj["message"] === "string") return obj["message"];
        if (typeof obj["content"] === "string") return obj["content"];
        if (typeof obj["text"] === "string") return obj["text"];
        if (typeof obj["display"] === "string") return obj["display"];
        if (typeof obj["input"] === "string" && obj["input"].trim()) return obj["input"];
        if (Array.isArray(obj["sources"])) {
            return (obj["sources"] as Array<{ title?: string; url?: string; content?: string }>)
                .map((s, i) => `### ${i + 1}. ${s.title || s.url}\n${s.content}`)
                .join("\n\n");
        }
        if (obj["data"] !== undefined) {
            return extractReadableText(obj["data"]);
        }
        if (obj["extracted"] !== undefined) {
            return typeof obj["extracted"] === "object" && obj["extracted"] !== null
                ? Object.entries(obj["extracted"])
                      .map(([k, v]) => `**${k.replace(/([A-Z])/g, " $1")}**: ${typeof v === "object" ? JSON.stringify(v) : v}`)
                      .join("\n\n")
                : String(obj["extracted"] ?? "");
        }
        if (obj["result"] !== undefined) {
            return extractReadableText(obj["result"]);
        }

        const entries = Object.entries(obj).filter(([k]) => !["_id", "__v"].includes(k));
        if (entries.length > 0) {
            return entries
                .map(([k, v]) => `**${k.replace(/([A-Z])/g, " $1")}**: ${typeof v === "object" ? JSON.stringify(v) : v}`)
                .join("\n\n");
        }
    }
    return String(unwrapped);
}

function safeParseJson(raw: string | undefined): Record<string, unknown> | undefined {
    if (!raw || !raw.trim()) return undefined;
    try {
        const parsed = JSON.parse(raw);
        return typeof parsed === "object" && parsed !== null ? parsed : undefined;
    } catch {
        return undefined;
    }
}

function normalizeHttpUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
        throw new Error("HTTP Request node is missing a URL.");
    }
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
        return new URL(withProtocol).toString();
    } catch {
        throw new Error(`Invalid URL "${trimmed}". Please enter a valid http(s) URL.`);
    }
}

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatInlineMarkdown(text: string): string {
    return text
        .replace(/\*\*(.+?)\*\*/g, '<strong style="color: #0f172a;">$1</strong>')
        .replace(/\*(.+?)\*/g, '<em style="color: #334155;">$1</em>')
        .replace(/`([^`]+)`/g, '<code style="background-color: #f1f5f9; color: #4338ca; padding: 2px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 13px;">$1</code>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color: #5138FF; text-decoration: underline; font-weight: 600;">$1</a>');
}

function renderObjectToHtml(obj: unknown): string {
    if (obj === null || obj === undefined) {
        return '<p style="color: #94a3b8; font-style: italic;">No content available.</p>';
    }

    if (Array.isArray(obj)) {
        if (obj.length === 0) return '<p style="color: #94a3b8; font-style: italic;">Empty list.</p>';
        return (
            '<div style="margin: 12px 0;">' +
            obj
                .map((item, idx) => {
                    if (typeof item === "object" && item !== null) {
                        return (
                            '<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 10px;">' +
                            `<div style="font-size: 11px; font-weight: 700; color: #5138FF; text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px;">Item #${idx + 1}</div>` +
                            renderObjectToHtml(item) +
                            '</div>'
                        );
                    }
                    return (
                        '<div style="padding: 8px 12px; background-color: #f8fafc; border-radius: 6px; margin-bottom: 6px; border: 1px solid #e2e8f0; font-size: 14px; color: #334155;">' +
                        escapeHtml(String(item)) +
                        '</div>'
                    );
                })
                .join("") +
            '</div>'
        );
    }

    if (typeof obj === "object") {
        const record = obj as Record<string, unknown>;

        // If it is a web search sources array:
        if (Array.isArray(record["sources"])) {
            const sources = record["sources"] as Array<{ title?: string; url?: string; content?: string }>;
            return (
                '<div style="margin: 14px 0;">' +
                '<h3 style="font-size: 16px; font-weight: 700; color: #1e293b; margin: 0 0 12px 0; border-left: 3px solid #5138FF; padding-left: 8px;">Verified Sources & Research</h3>' +
                sources
                    .map(
                        (s, idx) =>
                            '<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 10px;">' +
                            '<div style="font-weight: 700; font-size: 14px; margin-bottom: 4px;">' +
                            `<a href="${escapeHtml(s.url || "#")}" target="_blank" rel="noopener noreferrer" style="color: #5138FF; text-decoration: underline;">${idx + 1}. ${escapeHtml(s.title || s.url || "Source")}</a>` +
                            '</div>' +
                            `<p style="font-size: 13px; color: #475569; margin: 4px 0 0 0; line-height: 1.55;">${escapeHtml(s.content || "")}</p>` +
                            '</div>'
                    )
                    .join("") +
                '</div>'
            );
        }

        const entries = Object.entries(record);
        if (entries.length === 0) return '<p style="color: #94a3b8; font-style: italic;">Empty record.</p>';

        return (
            '<table style="width: 100%; border-collapse: separate; border-spacing: 0; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin: 12px 0;">' +
            entries
                .map(([k, v]) => {
                    const label = k.replace(/([A-Z])/g, " $1").replace(/_/g, " ");
                    const valHtml =
                        typeof v === "object" && v !== null
                            ? renderObjectToHtml(v)
                            : escapeHtml(String(v ?? ""));
                    return (
                        '<tr>' +
                        `<td style="padding: 10px 14px; font-weight: 600; font-size: 13px; color: #475569; border-bottom: 1px solid #e2e8f0; width: 32%; background-color: #f8fafc; text-transform: capitalize; vertical-align: top;">${escapeHtml(label)}</td>` +
                        `<td style="padding: 10px 14px; font-size: 13px; color: #1e293b; border-bottom: 1px solid #e2e8f0; line-height: 1.5;">${valHtml}</td>` +
                        '</tr>'
                    );
                })
                .join("") +
            '</table>'
        );
    }

    return `<p style="margin: 0 0 10px 0; line-height: 1.6; color: #334155;">${escapeHtml(String(obj))}</p>`;
}

function renderMarkdownTextToHtml(text: string): string {
    const lines = text.split("\n");
    const out: string[] = [];
    let inList = false;
    let listType: "ul" | "ol" | null = null;
    let inCode = false;
    let codeBuffer: string[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i] ?? "";
        const trimmed = line.trim();

        if (trimmed.startsWith("```")) {
            if (inCode) {
                out.push(
                    '<pre style="background-color: #0f172a; color: #f8fafc; padding: 14px 18px; border-radius: 8px; font-family: ui-monospace, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 1.5; overflow-x: auto; margin: 14px 0;"><code>' +
                        escapeHtml(codeBuffer.join("\n")) +
                        "</code></pre>"
                );
                codeBuffer = [];
                inCode = false;
            } else {
                if (inList) {
                    out.push(listType === "ul" ? "</ul>" : "</ol>");
                    inList = false;
                }
                inCode = true;
            }
            continue;
        }

        if (inCode) {
            codeBuffer.push(line);
            continue;
        }

        if (!trimmed) {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            continue;
        }

        // Detect JSON block inside text (e.g. { "foo": "bar" })
        if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
            try {
                const parsed = JSON.parse(trimmed);
                const unwrapped = unwrapWorkflowPayload(parsed);
                if (inList) {
                    out.push(listType === "ul" ? "</ul>" : "</ol>");
                    inList = false;
                }
                if (typeof unwrapped === "string") {
                    out.push(renderMarkdownTextToHtml(unwrapped));
                } else {
                    out.push(renderObjectToHtml(unwrapped));
                }
                continue;
            } catch {}
        }

        // Header lines like COURSE: CS302 or WEEK: 7
        if (/^[A-Z0-9\s]{2,18}:\s*.+$/.test(trimmed) && !trimmed.startsWith("HTTP") && !trimmed.startsWith("https")) {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            const colonIdx = trimmed.indexOf(":");
            const key = trimmed.slice(0, colonIdx).trim();
            const val = trimmed.slice(colonIdx + 1).trim();
            out.push(
                '<div style="display: inline-block; background-color: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; padding: 5px 12px; margin: 4px 6px 8px 0; font-size: 12px;">' +
                    `<strong style="color: #475569; text-transform: uppercase;">${escapeHtml(key)}:</strong> ` +
                    `<span style="color: #0f172a; font-weight: 700;">${escapeHtml(val)}</span>` +
                    '</div>'
            );
            continue;
        }

        // Headings:
        if (trimmed.startsWith("# ")) {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            out.push(
                '<h2 style="font-size: 20px; font-weight: 800; color: #0f172a; margin: 24px 0 10px 0; border-bottom: 2px solid #5138FF; padding-bottom: 6px; letter-spacing: -0.3px;">' +
                    formatInlineMarkdown(escapeHtml(trimmed.slice(2))) +
                    '</h2>'
            );
            continue;
        }
        if (trimmed.startsWith("## ")) {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            out.push(
                '<h3 style="font-size: 17px; font-weight: 700; color: #1e293b; margin: 20px 0 8px 0; border-left: 3px solid #5138FF; padding-left: 8px;">' +
                    formatInlineMarkdown(escapeHtml(trimmed.slice(3))) +
                    '</h3>'
            );
            continue;
        }
        if (trimmed.startsWith("### ")) {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            out.push(
                '<h4 style="font-size: 15px; font-weight: 700; color: #334155; margin: 16px 0 6px 0;">' +
                    formatInlineMarkdown(escapeHtml(trimmed.slice(4))) +
                    '</h4>'
            );
            continue;
        }

        // Horizontal Divider:
        if (trimmed === "---" || trimmed === "***") {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            out.push('<hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">');
            continue;
        }

        // Blockquotes:
        if (trimmed.startsWith("> ")) {
            if (inList) {
                out.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
            }
            out.push(
                '<blockquote style="border-left: 4px solid #5138FF; background-color: #f8fafc; margin: 12px 0; padding: 12px 18px; border-radius: 0 8px 8px 0; color: #475569; font-style: italic; font-size: 14px; line-height: 1.6;">' +
                    formatInlineMarkdown(escapeHtml(trimmed.slice(2))) +
                    '</blockquote>'
            );
            continue;
        }

        // Bullet lists:
        const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch && bulletMatch[1]) {
            if (!inList || listType !== "ul") {
                if (inList) out.push(listType === "ul" ? "</ul>" : "</ol>");
                out.push('<ul style="margin: 10px 0 14px 0; padding-left: 20px;">');
                inList = true;
                listType = "ul";
            }
            out.push(
                '<li style="margin-bottom: 6px; line-height: 1.6; color: #334155; font-size: 14px;">' +
                    formatInlineMarkdown(escapeHtml(bulletMatch[1])) +
                    '</li>'
            );
            continue;
        }

        // Numbered lists:
        const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
        if (numMatch && numMatch[2]) {
            if (!inList || listType !== "ol") {
                if (inList) out.push(listType === "ul" ? "</ul>" : "</ol>");
                out.push('<ol style="margin: 10px 0 14px 0; padding-left: 20px;">');
                inList = true;
                listType = "ol";
            }
            out.push(
                '<li style="margin-bottom: 6px; line-height: 1.6; color: #334155; font-size: 14px;">' +
                    formatInlineMarkdown(escapeHtml(numMatch[2])) +
                    '</li>'
            );
            continue;
        }

        if (inList) {
            out.push(listType === "ul" ? "</ul>" : "</ol>");
            inList = false;
        }

        out.push(
            '<p style="margin: 0 0 14px 0; line-height: 1.65; color: #334155; font-size: 14px;">' +
                formatInlineMarkdown(escapeHtml(trimmed)) +
                '</p>'
        );
    }

    if (inList) out.push(listType === "ul" ? "</ul>" : "</ol>");
    if (inCode) {
        out.push(
            '<pre style="background-color: #0f172a; color: #f8fafc; padding: 14px; border-radius: 8px;"><code>' +
                escapeHtml(codeBuffer.join("\n")) +
                '</code></pre>'
        );
    }

    return out.join("\n");
}

function buildStructuredHtmlEmail(
    subject: string,
    rawContent: string,
    recipientEmail?: string
): { htmlContent: string; textContent: string } {
    const isAlreadyFullHtml = /<html[\s\S]*>/i.test(rawContent);
    const bodyHtml = isAlreadyFullHtml ? rawContent : renderMarkdownTextToHtml(rawContent);

    const formattedDate = new Date().toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
    });

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased;">
  <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 640px; margin: 0 auto; background-color: #ffffff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    <!-- Brand Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #5138FF 0%, #6366F1 50%, #7C3AED 100%); padding: 32px 28px; text-align: left;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            <td>
              <span style="display: inline-block; background-color: rgba(255,255,255,0.22); color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 20px; margin-bottom: 12px;">Automated Workflow Digest</span>
              <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800; line-height: 1.35; letter-spacing: -0.3px;">${escapeHtml(subject)}</h1>
              <div style="margin-top: 8px; color: rgba(255,255,255,0.85); font-size: 12px; font-weight: 500;">📅 ${formattedDate}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <!-- Inner Body Content -->
    <tr>
      <td style="padding: 32px 28px; font-size: 15px; line-height: 1.7; color: #334155;">
        ${bodyHtml}
      </td>
    </tr>
    <!-- Footer -->
    <tr>
      <td style="background-color: #f8fafc; padding: 22px 28px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b;">
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #334155;">NodeFlow AI Workflow Engine</p>
        <p style="margin: 0; color: #94a3b8; font-size: 11px;">
          Delivered to <strong style="color: #64748b;">${escapeHtml(recipientEmail || "recipient")}</strong> &bull; Generated automatically by your configured pipeline
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

    // Strip tags for clean text fallback
    const textContent = rawContent.replace(/<[^>]*>/g, "").trim();

    return {
        htmlContent: fullHtml,
        textContent,
    };
}

async function executeDatabaseQuery(
    config: Record<string, string>,
    prevOutput: unknown,
    credentials?: Record<string, string>
): Promise<unknown> {
    const rawConnectionString = config["connectionString"] || credentials?.["mongoUri"] || "";
    const connectionString = interpolateTemplate(rawConnectionString, prevOutput).trim();
    const collectionName = interpolateTemplate(config["collection"] ?? "", prevOutput).trim();
    const operation = (config["operation"] ?? "find").trim();
    const limitNum = Math.min(Math.max(Number(config["limit"] ?? "20") || 20, 1), 100);

    if (!collectionName) {
        throw new Error("Database Query node requires a collection name.");
    }

    const rawQuery = interpolateTemplate(config["query"] ?? "{}", prevOutput).trim() || "{}";
    let queryObj: Record<string, unknown>;
    try {
        const parsed = JSON.parse(rawQuery);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            throw new Error("Query must be a JSON object.");
        }
        queryObj = parsed as Record<string, unknown>;
    } catch (err: unknown) {
        throw new Error(`Invalid Database Query JSON: ${err instanceof Error ? err.message : "parse error"}`);
    }

    let customConn: mongoose.Connection | null = null;
    try {
        if (!connectionString && process.env["ALLOW_APP_DB_QUERY"] !== "true") {
            throw new Error("Database Query node requires a connectionString.");
        }

        const conn = connectionString
            ? await mongoose
                  .createConnection(connectionString, { serverSelectionTimeoutMS: 5000 })
                  .asPromise()
            : mongoose.connection;

        if (connectionString) {
            customConn = conn;
        }

        const db = conn.db;
        if (!db) {
            throw new Error("Database connection is not ready yet.");
        }

        const collection = db.collection(collectionName);

        switch (operation) {
            case "find": {
                const records = await collection.find(queryObj).limit(limitNum).toArray();
                return { operation, collection: collectionName, count: records.length, records };
            }
            case "findOne": {
                const record = await collection.findOne(queryObj);
                return { operation, collection: collectionName, record };
            }
            case "countDocuments": {
                const count = await collection.countDocuments(queryObj);
                return { operation, collection: collectionName, count };
            }
            case "insertOne": {
                const res = await collection.insertOne(queryObj);
                return {
                    operation,
                    collection: collectionName,
                    acknowledged: res.acknowledged,
                    insertedId: res.insertedId,
                };
            }
            case "updateOne": {
                const rawUpdate = interpolateTemplate(config["update"] ?? "{}", prevOutput).trim() || "{}";
                const updateObj = JSON.parse(rawUpdate) as Record<string, unknown>;
                const res = await collection.updateOne(queryObj, updateObj);
                return {
                    operation,
                    collection: collectionName,
                    matchedCount: res.matchedCount,
                    modifiedCount: res.modifiedCount,
                };
            }
            case "deleteOne": {
                const res = await collection.deleteOne(queryObj);
                return {
                    operation,
                    collection: collectionName,
                    deletedCount: res.deletedCount,
                };
            }
            default:
                throw new Error(`Unsupported Database Query operation "${operation}".`);
        }
    } finally {
        if (customConn) {
            await customConn.close().catch(() => {});
        }
    }
}

function isValueEmpty(val: unknown): boolean {
    if (val === null || val === undefined) return true;
    if (typeof val === "string") return val.trim().length === 0;
    if (Array.isArray(val)) return val.length === 0;
    if (typeof val === "object") return Object.keys(val).length === 0;
    return false;
}

function resolveFieldPath(raw: string | undefined, prevOutput: unknown): unknown {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) return prevOutput;
    if (/\{\{[^}]+\}\}/.test(trimmed)) {
        return interpolateTemplate(trimmed, prevOutput);
    }
    return getNestedValue(prevOutput, trimmed);
}

function resolveFieldOrTemplate(raw: string | undefined, prevOutput: unknown): unknown {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) return prevOutput;
    if (/\{\{[^}]+\}\}/.test(trimmed)) {
        return interpolateTemplate(trimmed, prevOutput);
    }
    if (prevOutput && typeof prevOutput === "object") {
        const nested = getNestedValue(prevOutput, trimmed);
        if (nested !== undefined) return nested;
    }
    return trimmed;
}

function evaluateConditionOperator(actual: unknown, operator: string, expectedRaw: string): boolean {
    const actualStr = actual === null || actual === undefined ? "" : typeof actual === "string" ? actual : JSON.stringify(actual);
    const actualNum = Number(actual);
    const expectedNum = Number(expectedRaw);

    switch (operator) {
        case "equals":
            return actualStr === expectedRaw || (!Number.isNaN(actualNum) && !Number.isNaN(expectedNum) && actualStr !== "" && expectedRaw !== "" && actualNum === expectedNum);
        case "not_equals":
            return !evaluateConditionOperator(actual, "equals", expectedRaw);
        case "contains":
            return actualStr.toLowerCase().includes(expectedRaw.toLowerCase());
        case "not_contains":
            return !actualStr.toLowerCase().includes(expectedRaw.toLowerCase());
        case "starts_with":
            return actualStr.startsWith(expectedRaw);
        case "ends_with":
            return actualStr.endsWith(expectedRaw);
        case "greater_than":
            return !Number.isNaN(actualNum) && !Number.isNaN(expectedNum) && actualNum > expectedNum;
        case "greater_or_equal":
            return !Number.isNaN(actualNum) && !Number.isNaN(expectedNum) && actualNum >= expectedNum;
        case "less_than":
            return !Number.isNaN(actualNum) && !Number.isNaN(expectedNum) && actualNum < expectedNum;
        case "less_or_equal":
            return !Number.isNaN(actualNum) && !Number.isNaN(expectedNum) && actualNum <= expectedNum;
        case "is_empty":
            return isValueEmpty(actual);
        case "is_not_empty":
            return !isValueEmpty(actual);
        case "regex": {
            try {
                return new RegExp(expectedRaw).test(actualStr);
            } catch {
                return false;
            }
        }
        default:
            return Boolean(actual);
    }
}

function executeSandboxedCode(codeStr: string, input: unknown): unknown {
    const sandbox = {
        input,
        JSON,
        Math,
        Date,
        Array,
        Object,
        String,
        Number,
        Boolean,
        RegExp,
        console: {
            log: () => {},
            error: () => {},
            warn: () => {},
        },
    };
    const context = vm.createContext(sandbox);
    const wrapped = `(() => {
        ${codeStr}
    })()`;
    return vm.runInContext(wrapped, context, {
        timeout: 3000,
        displayErrors: true,
    });
}

interface NodeExecutionOutcome {
    output: unknown;
    activeHandles?: string[];
}

async function executeNode(
    node: WorkflowNode,
    prevOutput: unknown,
    credentials?: Record<string, string>
): Promise<NodeExecutionOutcome> {
    const label = node.data?.label ?? "";
    const config = node.data?.config ?? {};

    if (node.type === "trigger" || /manual|schedule|cron/i.test(label)) {
        if (/schedule|cron/i.test(label)) {
            return {
                output: {
                    trigger: "schedule",
                    cron: config["expression"] || "0 * * * *",
                    triggeredAt: new Date().toISOString(),
                    input: prevOutput ?? null,
                },
            };
        }
        return {
            output: {
                trigger: "manual",
                triggeredAt: new Date().toISOString(),
                input: prevOutput ?? null,
            },
        };
    }

    if (label === "Text Formatter") {
        const operation = (config["operation"] ?? "template").trim();
        const rawInput = config["input"] ?? "";
        const sourceText = rawInput.trim()
            ? interpolateTemplate(rawInput, prevOutput)
            : extractReadableText(prevOutput);

        switch (operation) {
            case "uppercase":
                return { output: { operation, text: sourceText.toUpperCase() } };
            case "lowercase":
                return { output: { operation, text: sourceText.toLowerCase() } };
            case "trim":
                return { output: { operation, text: sourceText.trim() } };
            case "replace": {
                const find = config["find"] ?? "";
                const replaceWith = interpolateTemplate(config["replaceWith"] ?? "", prevOutput);
                const replaced = find ? sourceText.split(find).join(replaceWith) : sourceText;
                return { output: { operation, text: replaced } };
            }
            case "split": {
                const delimiter = config["find"] ?? ",";
                const items = sourceText.split(delimiter).map((s) => s.trim());
                return { output: { operation, items, count: items.length } };
            }
            case "extract_json": {
                const parsed = JSON.parse(sourceText);
                return { output: { operation, data: parsed } };
            }
            case "stringify": {
                return {
                    output: {
                        operation,
                        text: typeof prevOutput === "string" ? prevOutput : JSON.stringify(prevOutput, null, 2),
                    },
                };
            }
            case "template":
            default:
                return { output: { operation: "template", text: sourceText } };
        }
    }

    if (label === "HTTP Request") {
        const interpolatedUrl = interpolateTemplate(config["url"] ?? "", prevOutput);
        const url = normalizeHttpUrl(interpolatedUrl);
        const method = (config["method"] ?? "GET").toUpperCase();
        const parsedTimeout = Number(config["timeoutMs"] ?? "10000");
        const timeoutMs = Number.isNaN(parsedTimeout) || parsedTimeout <= 0 ? 10000 : parsedTimeout;

        const headersObj = safeParseJson(config["headers"]) ?? {};
        const headers: Record<string, string> = {
            Accept: "application/json, text/plain, */*",
            "User-Agent": "AI-Workflow-Runner/1.0",
        };
        for (const [k, v] of Object.entries(headersObj)) {
            headers[k] = interpolateTemplate(String(v), prevOutput);
        }

        const init: { method: string; headers: Record<string, string>; body?: string } = {
            method,
            headers,
        };

        if (!["GET", "HEAD"].includes(method) && config["body"]?.trim()) {
            init.body = interpolateTemplate(config["body"], prevOutput);
            if (!headers["Content-Type"] && !headers["content-type"]) {
                headers["Content-Type"] = "application/json";
            }
        }

        const res = await fetchWithTimeout(url, init, timeoutMs);
        const text = await res.text();
        let data: unknown = text;
        try {
            data = JSON.parse(text);
        } catch {
            // Keep plain text response if not JSON
        }

        if (!res.ok) {
            throw new Error(
                `HTTP ${res.status} ${res.statusText}: ${typeof data === "string" ? data : JSON.stringify(data)}`
            );
        }

        return { output: { status: res.status, url, data } };
    }

    if (label === "Database Query") {
        return { output: await executeDatabaseQuery(config, prevOutput, credentials) };
    }

    if (label === "AI Chatbot") {
        const rawProvider = (config["provider"] ?? "").trim().toLowerCase();
        const rawModel = (config["model"] ?? "").trim();
        const fallbackCred = rawProvider === "groq"
            ? (credentials?.["groqApiKey"] || credentials?.["geminiApiKey"])
            : (credentials?.["geminiApiKey"] || credentials?.["groqApiKey"]);

        const apikey = (
            config["apikey"] ??
            fallbackCred ??
            (rawProvider === "groq" ? process.env["GROQ_API_KEY"] : process.env["GEMINI_API_KEY"]) ??
            process.env["GEMINI_API_KEY"] ??
            process.env["GROQ_API_KEY"] ??
            ""
        ).trim();

        const systemPrompt = interpolateTemplate(
            config["prompt"] ?? "You are a helpful assistant.",
            prevOutput
        );
        const parsedTemp = Number(config["temperature"] ?? "0.7");
        const temperature = Number.isNaN(parsedTemp) ? 0.7 : parsedTemp;

        if (!apikey) {
            throw new Error("AI Chatbot node is missing an API key. Please provide it in node config, the Credentials tab, or backend .env.");
        }

        const provider =
            rawProvider === "groq" || rawProvider === "gemini"
                ? rawProvider
                : apikey.startsWith("gsk_") || (rawModel && !rawModel.toLowerCase().startsWith("gemini"))
                  ? "groq"
                  : "gemini";

        const userMessage =
            typeof prevOutput === "string"
                ? prevOutput
                : JSON.stringify(prevOutput ?? "Hello");

        if (provider === "groq") {
            const model = rawModel || "llama-3.3-70b-versatile";
            const res = await fetchWithTimeout(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${apikey}`,
                    },
                    body: JSON.stringify({
                        model,
                        temperature,
                        messages: [
                            { role: "system", content: systemPrompt },
                            { role: "user", content: userMessage },
                        ],
                    }),
                },
                30000
            );

            const text = await res.text();
            if (!res.ok) {
                throw new Error(`Groq AI error (${res.status}): ${text}`);
            }
            const parsed = JSON.parse(text) as {
                choices?: Array<{ message?: { content?: string } }>;
            };
            const reply = parsed.choices?.[0]?.message?.content ?? "";
            return { output: reply };
        }

        const model = rawModel || "gemini-2.5-flash";
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const res = await fetchWithTimeout(
            geminiUrl,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apikey,
                },
                body: JSON.stringify({
                    system_instruction: { parts: [{ text: systemPrompt }] },
                    contents: [{ role: "user", parts: [{ text: userMessage }] }],
                    generationConfig: { temperature },
                }),
            },
            30000
        );

        const text = await res.text();
        if (!res.ok) {
            throw new Error(`Gemini AI error (${res.status}): ${text}`);
        }
        const parsed = JSON.parse(text) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const reply =
            parsed.candidates?.[0]?.content?.parts
                ?.map((part) => part.text ?? "")
                .join("") ?? "";
        return { output: reply };
    }

    if (label === "Send Email" || label === "Email") {
        const cleanPrev = unwrapWorkflowPayload(prevOutput);
        const to = interpolateTemplate(config["to"] ?? "", cleanPrev).trim();
        const subject = interpolateTemplate(config["subject"] ?? "", cleanPrev).trim();
        const rawMessage = config["message"] ?? "";
        let message = "";
        if (rawMessage.trim()) {
            message = interpolateTemplate(rawMessage, cleanPrev);
        } else if (cleanPrev !== undefined && cleanPrev !== null) {
            message = extractReadableText(cleanPrev);
        }

        if (!to || !subject) {
            throw new Error("Send Email node requires recipient ('to') and 'subject' fields.");
        }

        // Build human-readable, beautifully structured HTML & plain text email
        const { htmlContent, textContent } = buildStructuredHtmlEmail(subject, message, to);

        const brevoApiKey = (
            process.env["BREVO_API_KEY"] ??
            ""
        ).trim();

        const senderEmail = process.env["BREVO_SENDER_EMAIL"] || "webflow.orchestrator@gmail.com";
        const senderName = process.env["BREVO_SENDER_NAME"] || "Workflow Orchestrator";

        console.log(`[Send Email] Target: "${to}" | Subject: "${subject}" | Provider: ${brevoApiKey ? "Brevo (System Platform)" : "Simulated Dry-Run"}`);

        if (brevoApiKey) {
            try {
                const brevo = new BrevoClient({ apiKey: brevoApiKey });
                const recipients = to
                    .split(",")
                    .map((addr) => addr.trim())
                    .filter(Boolean)
                    .map((email) => ({ email }));

                const sendResult = await brevo.transactionalEmails.sendTransacEmail({
                    sender: {
                        name: senderName,
                        email: senderEmail,
                    },
                    to: recipients,
                    subject,
                    textContent,
                    htmlContent,
                });

                const messageId =
                    (sendResult as any)?.messageId ??
                    (sendResult as any)?.messageIds?.[0] ??
                    "sent";

                return {
                    output: {
                        success: true,
                        queued: true,
                        simulated: false,
                        provider: "brevo",
                        messageId,
                        to,
                        from: senderEmail,
                        subject,
                        previewText: textContent.slice(0, 300),
                        renderedHtml: htmlContent,
                    },
                };
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                throw new Error(`Brevo Email failed: ${msg}`);
            }
        }

        const resendApiKey = (config["resendApiKey"] ?? process.env["RESEND_API_KEY"] ?? "").trim();
        if (resendApiKey) {
            const sender = `${senderName} <${senderEmail}>`;
            const res = await fetchWithTimeout(
                "https://api.resend.com/emails",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${resendApiKey}`,
                    },
                    body: JSON.stringify({
                        from: sender,
                        to: to.split(",").map((addr) => addr.trim()).filter(Boolean),
                        subject,
                        text: textContent,
                        html: htmlContent,
                    }),
                },
                15000
            );
            const text = await res.text();
            if (!res.ok) {
                throw new Error(`Email send failed (${res.status}): ${text}`);
            }
            const parsed = safeParseJson(text);
            return {
                output: {
                    success: true,
                    queued: true,
                    simulated: false,
                    provider: "resend",
                    id: parsed?.["id"],
                    to,
                    from: senderEmail,
                    subject,
                    previewText: textContent.slice(0, 300),
                    renderedHtml: htmlContent,
                },
            };
        }

        return {
            output: {
                success: true,
                queued: false,
                simulated: true,
                provider: "simulated",
                to,
                from: senderEmail,
                subject,
                previewText: textContent.slice(0, 300),
                renderedHtml: htmlContent,
                note: "Dry-run: provide a Brevo API key in node config, Credentials tab, or BREVO_API_KEY env to send live emails.",
            },
        };
    }

    if (label === "Display Output") {
        const title = interpolateTemplate(config["title"] ?? "", prevOutput).trim();
        const source = (config["source"] ?? "auto").trim();
        const rawValue = config["value"] ?? "";

        let displayed: unknown;
        if (source === "prev") {
            displayed = prevOutput ?? null;
        } else if (source === "custom") {
            displayed = interpolateTemplate(rawValue, prevOutput);
        } else {
            displayed = rawValue.trim()
                ? interpolateTemplate(rawValue, prevOutput)
                : (prevOutput ?? null);
        }

        const display =
            typeof displayed === "string"
                ? displayed
                : JSON.stringify(displayed, null, 2);

        return {
            output: {
                ...(title ? { title } : {}),
                source,
                display,
                value: displayed,
            },
        };
    }

    if (label === "If / Else") {
        const operator = (config["operator"] ?? "is_not_empty").trim();
        const expectedValue = interpolateTemplate(config["value"] ?? "", prevOutput);
        const actualValue = resolveFieldPath(config["field"], prevOutput);
        const condition = evaluateConditionOperator(actualValue, operator, expectedValue);
        const branch = condition ? "true" : "false";
        return {
            output: {
                condition,
                branch,
                operator,
                actualValue,
                expectedValue,
                data: prevOutput,
            },
            activeHandles: [branch],
        };
    }

    if (label === "Compare Values") {
        const operator = (config["operator"] ?? "equals").trim();
        const leftValue = resolveFieldOrTemplate(config["leftValue"], prevOutput);
        const rightValue = interpolateTemplate(config["rightValue"] ?? "", prevOutput);
        const result = evaluateConditionOperator(leftValue, operator, rightValue);
        const branch = result ? "true" : "false";
        return {
            output: {
                result,
                branch,
                operator,
                leftValue,
                rightValue,
                data: prevOutput,
            },
            activeHandles: [branch],
        };
    }

    if (label === "Check Empty") {
        const mode = (config["mode"] ?? "is_empty").trim();
        const target = resolveFieldPath(config["field"], prevOutput);
        const empty = isValueEmpty(target);
        const result = mode === "is_not_empty" ? !empty : empty;
        const branch = result ? "true" : "false";
        return {
            output: {
                isEmpty: empty,
                mode,
                result,
                branch,
                data: prevOutput,
            },
            activeHandles: [branch],
        };
    }

    if (label === "Filter Data") {
        const arrayPath = (config["arrayPath"] ?? "").trim();
        const itemField = (config["field"] ?? "").trim();
        const operator = (config["operator"] ?? "equals").trim();
        const expectedValue = interpolateTemplate(config["value"] ?? "", prevOutput);

        let sourceList: unknown;
        if (arrayPath) {
            sourceList = getNestedValue(prevOutput, arrayPath);
        } else if (Array.isArray(prevOutput)) {
            sourceList = prevOutput;
        } else if (prevOutput && typeof prevOutput === "object") {
            const obj = prevOutput as Record<string, unknown>;
            sourceList = obj["records"] ?? obj["items"] ?? obj["data"];
        }

        if (!Array.isArray(sourceList)) {
            throw new Error("Filter Data node requires an input array (or records/items/data array).");
        }

        const records = sourceList.filter((item) => {
            const candidate = itemField && item && typeof item === "object"
                ? getNestedValue(item, itemField)
                : item;
            return evaluateConditionOperator(candidate, operator, expectedValue);
        });

        return {
            output: {
                total: sourceList.length,
                count: records.length,
                rejectedCount: sourceList.length - records.length,
                records,
            },
        };
    }

    if (label === "Switch") {
        const rawVal = resolveFieldOrTemplate(config["expression"], prevOutput);
        const valStr = rawVal === null || rawVal === undefined ? "" : typeof rawVal === "string" ? rawVal : JSON.stringify(rawVal);

        const cases: Array<{ handle: string; match: string }> = [
            { handle: "case1", match: interpolateTemplate(config["case1"] ?? "", prevOutput).trim() },
            { handle: "case2", match: interpolateTemplate(config["case2"] ?? "", prevOutput).trim() },
            { handle: "case3", match: interpolateTemplate(config["case3"] ?? "", prevOutput).trim() },
        ];

        const matched = cases.find((c) => c.match !== "" && c.match === valStr.trim());
        const matchedCase = matched ? matched.handle : "default";

        return {
            output: {
                value: rawVal,
                matchedCase,
                data: prevOutput,
            },
            activeHandles: [matchedCase],
        };
    }

    if (label === "Web Search" || label === "Tavily Search") {
        const queryTemplate = (config["query"] ?? config["topic"] ?? "").trim();
        const searchQuery = queryTemplate
            ? interpolateTemplate(queryTemplate, prevOutput).trim()
            : extractReadableText(prevOutput).trim();

        if (!searchQuery) {
            throw new Error("Web Search node requires a search query or topic.");
        }

        const apiKey = (
            process.env["TAVILY_API_KEY"] ??
            ""
        ).trim();
        if (!apiKey) {
            throw new Error("Tavily API key is not configured on the server. Please set TAVILY_API_KEY in backend .env.");
        }

        const searchDepth = (config["searchDepth"] ?? "basic").trim();
        const parsedMax = Number(config["maxResults"] ?? "5");
        const maxResults = Number.isNaN(parsedMax) || parsedMax <= 0 ? 5 : Math.min(parsedMax, 20);

        const res = await fetchWithTimeout(
            "https://api.tavily.com/search",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    api_key: apiKey,
                    query: searchQuery,
                    search_depth: searchDepth,
                    max_results: maxResults,
                }),
            },
            25000
        );

        const text = await res.text();
        if (!res.ok) {
            throw new Error(`Tavily search failed (${res.status}): ${text}`);
        }

        const parsed = safeParseJson(text) as {
            results?: Array<{
                title?: string;
                url?: string;
                content?: string;
                score?: number;
            }>;
        } | undefined;

        const rawResults = parsed?.results ?? [];
        // Extract only sources (links) and their content fetched
        const sources = rawResults
            .map((item) => ({
                url: String(item.url ?? "").trim(),
                content: String(item.content ?? "").trim(),
            }))
            .filter((s) => s.url || s.content);

        const formattedDisplay = sources.length > 0
            ? sources.map((s, idx) => `[Source ${idx + 1}] ${s.url}\n${s.content}`).join("\n\n")
            : "No sources found.";

        return {
            output: {
                query: searchQuery,
                count: sources.length,
                sources,
                display: formattedDisplay,
                text: formattedDisplay,
            },
        };
    }

    if (label === "Telegram Bot" || label === "Telegram") {
        // System platform feature: always use TELEGRAM_BOT_TOKEN from backend environment
        const botToken = (process.env["TELEGRAM_BOT_TOKEN"] ?? "").trim();
        const rawChatId = (config["chatId"] ?? credentials?.["telegramChatId"] ?? "").trim();
        const chatId = interpolateTemplate(rawChatId, prevOutput).trim();
        const rawMessage = config["message"] ?? "";
        const messageText = rawMessage.trim()
            ? interpolateTemplate(rawMessage, prevOutput)
            : extractReadableText(prevOutput);
        const parseMode = (config["parseMode"] ?? "Markdown").trim();

        if (!botToken) {
            throw new Error("System Telegram Bot token is not configured in backend .env (TELEGRAM_BOT_TOKEN).");
        }
        if (!chatId) {
            throw new Error("Telegram Bot node requires a Chat ID (provide in node config, Credentials tab, or tap Start on @HardikPaliwalBot).");
        }
        if (!messageText) {
            throw new Error("Telegram Bot node has no message text to send.");
        }

        const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
        const payload: Record<string, unknown> = {
            chat_id: chatId,
            text: messageText,
        };
        if (parseMode && parseMode !== "None") {
            payload["parse_mode"] = parseMode;
        }

        let res = await fetchWithTimeout(
            telegramUrl,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            },
            15000
        );

        let text = await res.text();
        let parsed = safeParseJson(text);

        // Safe retry: if Telegram markdown entity parsing fails, retry as plain text automatically
        if ((!res.ok || (parsed && parsed["ok"] === false)) && payload["parse_mode"]) {
            console.warn(`[Telegram Bot] Markdown formatting rejected by Telegram (${text}). Retrying as plain text...`);
            delete payload["parse_mode"];
            res = await fetchWithTimeout(
                telegramUrl,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                },
                15000
            );
            text = await res.text();
            parsed = safeParseJson(text);
        }

        if (!res.ok || (parsed && parsed["ok"] === false)) {
            throw new Error(`Telegram send failed: ${text}`);
        }

        return {
            output: {
                success: true,
                chatId,
                messageId: (parsed?.["result"] as Record<string, unknown> | undefined)?.["message_id"],
                message: messageText,
            },
        };
    }

    if (label === "Notion") {
        const apiKey = (
            credentials?.["notionApiKey"] ??
            process.env["NOTION_API_KEY"] ??
            config["apiKey"] ??
            ""
        ).trim();

        if (!apiKey) {
            throw new Error("Notion is not connected. Please connect your Notion account in the Credentials panel");
        }

        const rawTarget = interpolateTemplate(
            config["pageUrl"] ?? config["databaseId"] ?? config["pageId"] ?? credentials?.["notionDatabaseId"] ?? "",
            prevOutput
        ).trim();

        if (!rawTarget) {
            throw new Error("Notion node requires a Page URL or ID (provide in node config or Credentials panel).");
        }

        let cleanId = rawTarget;
        const urlMatch = rawTarget.match(/([a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
        if (urlMatch) {
            const rawHex = urlMatch[1]!.replace(/-/g, "").toLowerCase();
            cleanId = `${rawHex.slice(0, 8)}-${rawHex.slice(8, 12)}-${rawHex.slice(12, 16)}-${rawHex.slice(16, 20)}-${rawHex.slice(20)}`;
        }

        const action = (config["action"] ?? config["targetType"] ?? "append").toLowerCase();
        const title = interpolateTemplate(config["title"] ?? "Workflow Output", prevOutput).trim() || "Workflow Output";
        const rawContent = config["content"] ?? "";
        const contentText = rawContent.trim()
            ? interpolateTemplate(rawContent, prevOutput)
            : extractReadableText(prevOutput);

        const notion = new NotionClient({ auth: apiKey });

        const chunks: string[] = [];
        if (contentText.trim()) {
            const lines = contentText.split("\n");
            for (const line of lines) {
                if (!line.trim()) continue;
                for (let i = 0; i < line.length; i += 2000) {
                    chunks.push(line.slice(i, i + 2000));
                }
            }
        }
        if (chunks.length === 0 && contentText) {
            chunks.push(contentText.slice(0, 2000));
        }

        const blocks = chunks.map((chunk) => ({
            object: "block" as const,
            type: "paragraph" as const,
            paragraph: {
                rich_text: [
                    {
                        type: "text" as const,
                        text: { content: chunk },
                    },
                ],
            },
        }));

        if (action === "database") {
            try {
                const created = await notion.pages.create({
                    parent: { database_id: cleanId },
                    properties: {
                        title: {
                            title: [{ type: "text", text: { content: title.slice(0, 2000) } }],
                        },
                    },
                    children: blocks.length > 0 ? (blocks as any) : undefined,
                });
                return {
                    output: {
                        success: true,
                        action: "database_entry_created",
                        pageId: created.id,
                        url: (created as any).url,
                        title,
                    },
                };
            } catch (err: any) {
                throw new Error(`Notion SDK error (database item): ${err.message || err}`);
            }
        }

        if (action === "child_page" || action === "subpage" || action === "create_page") {
            try {
                const created = await notion.pages.create({
                    parent: { page_id: cleanId },
                    properties: {
                        title: {
                            title: [{ type: "text", text: { content: title.slice(0, 2000) } }],
                        },
                    },
                    children: blocks.length > 0 ? (blocks as any) : undefined,
                });
                return {
                    output: {
                        success: true,
                        action: "child_page_created",
                        pageId: created.id,
                        url: (created as any).url,
                        title,
                    },
                };
            } catch (err: any) {
                throw new Error(`Notion SDK error (child page): ${err.message || err}`);
            }
        }

        // Default action: Append content blocks to existing Notion page
        try {
            if (blocks.length === 0) {
                blocks.push({
                    object: "block" as const,
                    type: "paragraph" as const,
                    paragraph: {
                        rich_text: [{ type: "text" as const, text: { content: "(empty content)" } }],
                    },
                });
            }
            await notion.blocks.children.append({
                block_id: cleanId,
                children: blocks as any,
            });
            return {
                output: {
                    success: true,
                    action: "content_appended_to_page",
                    pageId: cleanId,
                    blocksAdded: blocks.length,
                    timestamp: new Date().toISOString(),
                },
            };
        } catch (err: any) {
            throw new Error(`Notion SDK error (append to page): ${err.message || err}`);
        }
    }

    if (label === "AI Extractor") {
        const apikey = (
            config["apikey"] ??
            credentials?.["geminiApiKey"] ??
            credentials?.["groqApiKey"] ??
            process.env["GEMINI_API_KEY"] ??
            process.env["GROQ_API_KEY"] ??
            ""
        ).trim();
        const rawProvider = (config["provider"] ?? "").trim().toLowerCase();
        const rawModel = (config["model"] ?? "").trim();
        const schemaGoal = interpolateTemplate(
            config["fields"] ?? "Extract main title, key points (array), summary, and sentiment",
            prevOutput
        );

        const rawInput = config["text"] ?? "";
        const sourceText = rawInput.trim()
            ? interpolateTemplate(rawInput, prevOutput)
            : extractReadableText(prevOutput);

        if (!apikey) {
            throw new Error("AI Extractor node requires an API key (provide in node config, Credentials tab, or backend .env).");
        }
        if (!sourceText.trim()) {
            throw new Error("AI Extractor has no input text to process.");
        }

        const promptInstruction = `Extract the requested data from the provided text into valid JSON with fields: ${schemaGoal}. Respond with ONLY the raw JSON object, no markdown codeblocks, no explanations.`;

        const provider =
            rawProvider === "groq" || rawProvider === "gemini"
                ? rawProvider
                : apikey.startsWith("gsk_")
                  ? "groq"
                  : "gemini";

        let responseText = "";
        if (provider === "groq") {
            const model = rawModel || "llama-3.3-70b-versatile";
            const res = await fetchWithTimeout(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${apikey}`,
                    },
                    body: JSON.stringify({
                        model,
                        response_format: { type: "json_object" },
                        messages: [
                            { role: "system", content: promptInstruction },
                            { role: "user", content: sourceText },
                        ],
                    }),
                },
                30000
            );
            const raw = await res.text();
            if (!res.ok) throw new Error(`Groq error (${res.status}): ${raw}`);
            const p = JSON.parse(raw) as { choices?: Array<{ message?: { content?: string } }> };
            responseText = p.choices?.[0]?.message?.content ?? "{}";
        } else {
            const model = rawModel || "gemini-2.5-flash";
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
            const res = await fetchWithTimeout(
                geminiUrl,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": apikey,
                    },
                    body: JSON.stringify({
                        system_instruction: { parts: [{ text: promptInstruction }] },
                        contents: [{ role: "user", parts: [{ text: sourceText }] }],
                        generationConfig: {
                            responseMimeType: "application/json",
                        },
                    }),
                },
                30000
            );
            const raw = await res.text();
            if (!res.ok) throw new Error(`Gemini error (${res.status}): ${raw}`);
            const p = JSON.parse(raw) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
            responseText = p.candidates?.[0]?.content?.parts?.map((x) => x.text ?? "").join("") ?? "{}";
        }

        let parsedData: unknown = responseText;
        try {
            const cleaned = responseText.replace(/```json\s*|```/g, "").trim();
            parsedData = JSON.parse(cleaned);
        } catch {
            // Keep raw if parse fails
        }

        return {
            output: {
                extracted: parsedData,
                text: typeof parsedData === "string" ? parsedData : JSON.stringify(parsedData, null, 2),
                display: JSON.stringify(parsedData, null, 2),
            },
        };
    }

    if (label === "Data Extractor") {
        const extractType = (config["extractType"] ?? "urls").trim();
        const rawInput = config["input"] ?? "";
        const sourceText = rawInput.trim()
            ? interpolateTemplate(rawInput, prevOutput)
            : extractReadableText(prevOutput);

        let matches: string[] = [];
        switch (extractType) {
            case "urls": {
                const regex = /https?:\/\/[^\s"'<>)\]]+/gi;
                matches = sourceText.match(regex) || [];
                break;
            }
            case "emails": {
                const regex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
                matches = sourceText.match(regex) || [];
                break;
            }
            case "numbers": {
                const regex = /-?\d+(?:\.\d+)?/g;
                matches = sourceText.match(regex) || [];
                break;
            }
            case "phones": {
                const regex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
                matches = sourceText.match(regex) || [];
                break;
            }
          
            case "regex": {
                //name regex -- [a-z]+(?: [a-z]+)+
                //flags --- gi
                const pattern = config["pattern"] ?? "";
                if (!pattern) throw new Error("Data Extractor requires a regex pattern.");
                const flags = config["flags"] ?? "g";
                const customReg = new RegExp(pattern, flags);
                matches = sourceText.match(customReg) || [];
                break;
            }
            default:
                matches = [];
        }

        const uniqueMatches = Array.from(new Set(matches));
        return {
            output: {
                extractType,
                count: uniqueMatches.length,
                matches: uniqueMatches,
                text: uniqueMatches.join("\n"),
                display: uniqueMatches.join("\n"),
            },
        };
    }

    if (label === "Code Runner") {
        const rawCode = config["code"] ?? "return input;";
        try {
            const outcome = executeSandboxedCode(rawCode, prevOutput);
            return {
                output: {
                    result: outcome,
                    display: typeof outcome === "string" ? outcome : JSON.stringify(outcome, null, 2),
                    text: typeof outcome === "string" ? outcome : JSON.stringify(outcome, null, 2),
                },
            };
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            throw new Error(`Code Runner error: ${msg}`);
        }
    }

    if (label === "Delay") {
        const parsedDuration = Number(config["duration"] ?? "1");
        const duration = Number.isNaN(parsedDuration) || parsedDuration < 0 ? 1 : parsedDuration;
        const unit = (config["unit"] ?? "seconds").trim().toLowerCase();

        let ms = duration * 1000;
        if (unit === "milliseconds" || unit === "ms") {
            ms = duration;
        } else if (unit === "minutes" || unit === "m") {
            ms = duration * 60 * 1000;
        }

        // Cap delay to 5 minutes max for safety
        const cappedMs = Math.min(ms, 5 * 60 * 1000);
        await new Promise((resolve) => setTimeout(resolve, cappedMs));

        return {
            output: {
                delayedMs: cappedMs,
                data: prevOutput,
            },
        };
    }

    throw new Error(`Unknown node type/label: "${label}"`);
}

export async function executeWorkflow(
    nodes: WorkflowNode[],
    edges: WorkflowEdge[],
    initialInput: unknown = null,
    onProgress?: (event: ExecutionProgressEvent) => void,
    credentials?: Record<string, string>
): Promise<WorkflowExecutionResult> {
    if (nodes.length === 0) {
        throw new Error("Workflow has no nodes to execute.");
    }

    const triggerNodes = nodes.filter((n) => n.type === "trigger" || /manual|schedule|cron/i.test(n.data?.label ?? ""));
    if (triggerNodes.length === 0) {
        throw new Error("Every workflow must have a Trigger node (e.g. Manual Trigger or Schedule Trigger).");
    }
    const startNode = triggerNodes[0]!;

    const nodeMap = new Map<string, WorkflowNode>(nodes.map((n) => [n.id, n]));
    const outgoingEdges = new Map<string, WorkflowEdge[]>();
    for (const edge of edges) {
        if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) continue;
        const list = outgoingEdges.get(edge.source) ?? [];
        const duplicate = list.some(
            (e) => e.target === edge.target && (e.sourceHandle ?? null) === (edge.sourceHandle ?? null)
        );
        if (!duplicate) {
            list.push(edge);
        }
        outgoingEdges.set(edge.source, list);
    }

    const reachable = new Set<string>([startNode.id]);
    const bfsQueue: string[] = [startNode.id];
    while (bfsQueue.length > 0) {
        const id = bfsQueue.shift()!;
        for (const edge of outgoingEdges.get(id) ?? []) {
            if (!reachable.has(edge.target)) {
                reachable.add(edge.target);
                bfsQueue.push(edge.target);
            }
        }
    }

    if (reachable.size <= 1) {
        throw new Error("No edges connected from Trigger node. Connect at least one node with an edge to run.");
    }

    const remainingIncoming = new Map<string, number>();
    const activeIncomingCount = new Map<string, number>();
    const activeParents = new Map<string, string[]>();
    for (const id of reachable) {
        remainingIncoming.set(id, 0);
        activeIncomingCount.set(id, 0);
        activeParents.set(id, []);
    }
    for (const sourceId of reachable) {
        for (const edge of outgoingEdges.get(sourceId) ?? []) {
            if (!reachable.has(edge.target)) continue;
            remainingIncoming.set(edge.target, (remainingIncoming.get(edge.target) ?? 0) + 1);
        }
    }

    if ((remainingIncoming.get(startNode.id) ?? 0) > 0) {
        throw new Error("Cycle detected pointing back into the Trigger node.");
    }

    // Upfront cycle check across the reachable subgraph so conditional branch skips never look like cycles
    const topoInDegree = new Map(remainingIncoming);
    const topoQueue: string[] = [startNode.id];
    let topoVisited = 0;
    while (topoQueue.length > 0) {
        const id = topoQueue.shift()!;
        topoVisited += 1;
        for (const edge of outgoingEdges.get(id) ?? []) {
            if (!reachable.has(edge.target)) continue;
            const deg = (topoInDegree.get(edge.target) ?? 0) - 1;
            topoInDegree.set(edge.target, deg);
            if (deg === 0) {
                topoQueue.push(edge.target);
            }
        }
    }
    if (topoVisited < reachable.size) {
        throw new Error("Cycle detected in workflow graph; cannot execute cyclic edges.");
    }

    let currentWave: string[] = [startNode.id];
    const outputsByNodeId = new Map<string, unknown>();
    const nodeResults: Record<string, NodeExecutionResult> = {};
    const executionOrder: string[] = [];
    let finalOutput: unknown = null;

    const resolveEdgeTransition = (
        sourceId: string,
        edge: WorkflowEdge,
        isActive: boolean,
        nextWaveSet: Set<string>
    ) => {
        if (!reachable.has(edge.target)) return;
        const nextRemaining = (remainingIncoming.get(edge.target) ?? 0) - 1;
        remainingIncoming.set(edge.target, nextRemaining);

        if (isActive) {
            activeIncomingCount.set(edge.target, (activeIncomingCount.get(edge.target) ?? 0) + 1);
            const list = activeParents.get(edge.target) ?? [];
            if (!list.includes(sourceId)) {
                list.push(sourceId);
            }
            activeParents.set(edge.target, list);
        }

        if (nextRemaining === 0) {
            if ((activeIncomingCount.get(edge.target) ?? 0) > 0) {
                nextWaveSet.add(edge.target);
            } else {
                const skippedNode = nodeMap.get(edge.target);
                const skippedLabel = skippedNode?.data?.label ?? skippedNode?.type ?? edge.target;
                nodeResults[edge.target] = {
                    nodeId: edge.target,
                    label: skippedLabel,
                    status: "skipped",
                };
                onProgress?.({ type: "node_skipped", nodeId: edge.target, label: skippedLabel });
                for (const downstreamEdge of outgoingEdges.get(edge.target) ?? []) {
                    resolveEdgeTransition(edge.target, downstreamEdge, false, nextWaveSet);
                }
            }
        }
    };

    while (currentWave.length > 0) {
        const nextWaveSet = new Set<string>();
        let waveFailed = false;

        await Promise.all(
            currentWave.map(async (nodeId) => {
                const node = nodeMap.get(nodeId);
                if (!node) return;

                const label = node.data?.label ?? node.type;
                onProgress?.({ type: "node_start", nodeId: node.id, label });

                const parentIds = activeParents.get(node.id) ?? [];
                let nodeInput: unknown = initialInput;
                if (parentIds.length === 1) {
                    nodeInput = outputsByNodeId.get(parentIds[0]!);
                } else if (parentIds.length > 1) {
                    const merged: Record<string, unknown> = {};
                    for (const pId of parentIds) {
                        const pNode = nodeMap.get(pId);
                        const key = pNode?.data?.label ? `${pNode.data.label}_${pId}` : pId;
                        merged[key] = outputsByNodeId.get(pId);
                    }
                    nodeInput = merged;
                }

                executionOrder.push(node.id);

                try {
                    const outcome = await executeNode(node, nodeInput, credentials);
                    outputsByNodeId.set(node.id, outcome.output);
                    nodeResults[node.id] = {
                        nodeId: node.id,
                        label,
                        status: "success",
                        output: outcome.output,
                    };
                    finalOutput = outcome.output;
                    onProgress?.({ type: "node_success", nodeId: node.id, label, output: outcome.output });

                    for (const edge of outgoingEdges.get(node.id) ?? []) {
                        const isEdgeActive = outcome.activeHandles
                            ? edge.sourceHandle
                                ? outcome.activeHandles.includes(edge.sourceHandle)
                                : outcome.activeHandles.includes("true") || outcome.activeHandles.includes("default")
                            : true;
                        resolveEdgeTransition(node.id, edge, isEdgeActive, nextWaveSet);
                    }
                } catch (err: unknown) {
                    waveFailed = true;
                    const message = err instanceof Error ? err.message : "Node execution failed";
                    nodeResults[node.id] = {
                        nodeId: node.id,
                        label,
                        status: "failed",
                        error: message,
                    };
                    onProgress?.({ type: "node_error", nodeId: node.id, label, error: message });
                }
            })
        );

        if (waveFailed) {
            const failedResult: WorkflowExecutionResult = {
                success: false,
                nodeResults,
                executionOrder,
                finalOutput: null,
            };
            onProgress?.({ type: "done", result: failedResult });
            return failedResult;
        }

        currentWave = Array.from(nextWaveSet);
    }

    const result: WorkflowExecutionResult = {
        success: true,
        nodeResults,
        executionOrder,
        finalOutput,
    };
    onProgress?.({ type: "done", result });
    return result;
}
