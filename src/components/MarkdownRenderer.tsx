import { useState, isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
}

function extractTextFromNode(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromNode).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextFromNode(node.props.children);
  }
  return "";
}

function CodeBlock({
  language,
  codeText,
  children,
}: {
  language: string;
  codeText: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText.replace(/\n$/, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-lg border border-slate-200 bg-[#F7F8FA]">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/70 px-3 py-1.5">
        <span className="font-mono text-xs text-slate-600 lowercase">
          {language || "note"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#0F2942] whitespace-nowrap shrink-0"
          aria-label="Copy text"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#0F766E]" />
              <span className="text-[#0F766E]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="zyron-scroll overflow-x-auto p-3.5 text-[13.5px] leading-relaxed">
        <pre className="m-0 bg-transparent p-0 font-mono">{children}</pre>
      </div>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  isStreaming = false,
}: MarkdownRendererProps) {
  return (
    <div className="text-[15px] leading-[1.7] text-slate-800 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-5 mb-2.5 text-lg font-bold tracking-tight text-[#0F2942] first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-4 mb-2 text-base font-semibold tracking-tight text-[#0F2942] first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3.5 mb-1.5 text-[15px] font-semibold text-[#0F2942] first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="mb-3 ml-5 list-disc space-y-1.5 marker:text-[#0F766E] last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 ml-5 list-decimal space-y-1.5 marker:font-medium marker:text-[#0F2942] last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3.5 rounded-lg border border-slate-200 bg-[#F7F8FA] px-4 py-2.5 text-slate-700">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4 border-slate-200" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#0F766E] underline decoration-[#0F766E]/40 underline-offset-2 hover:text-[#0F2942]"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="zyron-scroll my-3.5 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-sm tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-slate-200 bg-[#F7F8FA] text-xs font-semibold text-[#0F2942]">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 whitespace-nowrap">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-slate-200 px-3.5 py-2.5 text-slate-700">
              {children}
            </td>
          ),
          pre: ({ children }) => {
            let language = "code";
            if (isValidElement<{ className?: string }>(children)) {
              const cls = children.props.className || "";
              const match = /language-([^\s]+)/.exec(cls);
              if (match?.[1]) {
                language = match[1];
              }
            }
            const codeText = extractTextFromNode(children);
            return (
              <CodeBlock language={language} codeText={codeText}>
                {children}
              </CodeBlock>
            );
          },
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(
              className &&
                (className.includes("language-") || className.includes("hljs"))
            );
            if (isBlock) {
              return (
                <code className={`${className ?? ""} font-mono`} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="rounded border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[13px] text-[#0F2942]"
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && (
        <span
          className="ml-1 inline-block h-4 w-0.5 align-text-bottom bg-[#0F766E]"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
