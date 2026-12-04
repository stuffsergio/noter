import { ContextMenuProvider } from "@/components/context-menu/ContextMenuProvider";
import { EditorLayout } from "@/features/editor/EditorLayout";

export default function EditorPage() {
  return (
    <ContextMenuProvider>
      <EditorLayout />
    </ContextMenuProvider>
  );
}
