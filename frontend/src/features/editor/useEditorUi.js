import { useContext } from "react";
import { EditorUiContext } from "./editor-ui-context";

export function useEditorUi() {
  const value = useContext(EditorUiContext);
  if (!value) throw new Error("useEditorUi debe usarse dentro de EditorUiProvider");
  return value;
}
