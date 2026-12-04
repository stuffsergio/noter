import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

export const slashPluginKey = new PluginKey("slashCommand");

export function readSlash(view) {
  const { selection } = view.state;
  if (!selection.empty) return null;
  const parent = selection.$from.parent;
  if (!parent.isTextblock || parent.type.spec.code || parent.type.name === "codeBlock") return null;
  const text = parent.textBetween(0, selection.$from.parentOffset, "\n", "\ufffc");
  const match = text.match(/(?:^|\s)(\/\S*)$/);
  if (!match) return null;
  const token = match[1];
  const from = selection.$from.pos - token.length;
  const coords = view.coordsAtPos(Math.max(1, from));
  return {
    query: token.slice(1),
    from,
    to: selection.$from.pos,
    left: coords.left,
    bottom: coords.bottom,
  };
}

export const SlashCommand = Extension.create({
  name: "slashCommand",
  addOptions() {
    return { onChange: () => {} };
  },
  addProseMirrorPlugins() {
    const onChange = this.options.onChange;
    return [
      new Plugin({
        key: slashPluginKey,
        view() {
          return {
            update(view, previous) {
              if (
                previous &&
                view.state.doc.eq(previous.doc) &&
                view.state.selection.eq(previous.selection)
              ) {
                return;
              }
              onChange(readSlash(view));
            },
          };
        },
      }),
    ];
  },
});
