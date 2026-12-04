import { NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { codeLanguages } from "./lowlight";

export function CodeBlockView({ node, updateAttributes }) {
  const language = node.attrs.language || "";

  return (
    <NodeViewWrapper className="code-block">
      <select
        contentEditable={false}
        aria-label="Lenguaje del bloque de código"
        value={codeLanguages.some(([name]) => name === language) ? language : ""}
        onChange={(event) => updateAttributes({ language: event.target.value || null })}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <option value="">Texto</option>
        {codeLanguages.map(([name, label]) => (
          <option key={name} value={name}>
            {label}
          </option>
        ))}
      </select>
      <pre>
        <NodeViewContent />
      </pre>
    </NodeViewWrapper>
  );
}
