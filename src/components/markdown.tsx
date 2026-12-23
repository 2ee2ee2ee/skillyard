import Markdown from "react-markdown";
import { PromptBlock } from "@/components/copy-block";

/** The text inside a code block, without its markup. */
function plainText(node: unknown): string {
  const { value = "", children = [] } = node as { value?: string; children?: unknown[] };
  return (value + children.map(plainText).join("")).trim();
}

/**
 * Publishers write READMEs, so they are untrusted. react-markdown never renders
 * raw HTML, and images are dropped so that a README can't call another server.
 */
export function Readme({ children }: { children: string }) {
  return (
    <div className="prose">
      <Markdown disallowedElements={["img"]} components={{ h1: "h3", h2: "h3", pre: ({ node }) => <PromptBlock prompt={plainText(node)} /> }}>
        {children}
      </Markdown>
    </div>
  );
}
