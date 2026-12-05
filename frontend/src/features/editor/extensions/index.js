import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import Underline from "@tiptap/extension-underline";
import StarterKit from "@tiptap/starter-kit";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { CodeBlockView } from "./CodeBlockView";
import { lowlight } from "./lowlight";
import { SlashCommand } from "./slash-command";

const CodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },
});

export function createExtensions(onSlash, collab) {
  return [
    StarterKit.configure({
      codeBlock: false,
      link: false,
      underline: false,
      ...(collab ? { undoRedo: false } : {}),
    }),
    Underline,
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      defaultProtocol: "https",
      HTMLAttributes: { rel: "noopener noreferrer" },
    }),
    TaskList,
    TaskItem.configure({
      nested: true,
      a11y: {
        checkboxLabel: (_node, checked) => (checked ? "Tarea hecha" : "Tarea pendiente"),
      },
    }),
    Placeholder.configure({
      placeholder: "Escribe algo, o pulsa / para ver los comandos",
    }),
    CodeBlock.configure({ lowlight, defaultLanguage: null }),
    SlashCommand.configure({ onChange: onSlash }),
    ...(collab
      ? [
          Collaboration.configure({ document: collab.ydoc }),
          CollaborationCaret.configure({
            provider: collab.provider,
            user: collab.user,
          }),
        ]
      : []),
  ];
}
