import { IconFileAdd } from "@/components/icons/animated/IconFileAdd";
import { IconFileCheck } from "@/components/icons/animated/IconFileCheck";
import { IconFileCopy } from "@/components/icons/animated/IconFileCopy";
import { IconFileEdit } from "@/components/icons/animated/IconFileEdit";
import { IconFileLocked } from "@/components/icons/animated/IconFileLocked";
import { IconFileSearch } from "@/components/icons/animated/IconFileSearch";
import { IconFolderAdd } from "@/components/icons/animated/IconFolderAdd";
import { IconFolderOpen } from "@/components/icons/animated/IconFolderOpen";
import { IconFolders } from "@/components/icons/animated/IconFolders";

// Contenedores PixilUI (buttons, [data-pxi]) disparan hover; [data-pxi-play] dispara un ciclo al clic.
// Los iconos no fijan size: heredan width/height de clases Tailwind (p. ej. size-4).

/** Documento genérico en el árbol (PixilUI file-copy: página principal sin animar el duplicado en reposo). */
export function FileIcon(props) {
  return <IconFileCopy {...props} />;
}

export function FilePlusIcon(props) {
  return <IconFileAdd {...props} />;
}

export function FileSearchIcon(props) {
  return <IconFileSearch {...props} />;
}

export function LockIcon(props) {
  return <IconFileLocked {...props} />;
}

export function EditIcon(props) {
  return <IconFileEdit {...props} />;
}

export function CheckIcon(props) {
  return <IconFileCheck {...props} />;
}

export function FolderPlusIcon(props) {
  return <IconFolderAdd {...props} />;
}

export function DownloadIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v10.5M17.25 9.75 12 15 6.75 9.75" />
      <path strokeLinecap="round" d="M5.25 19.5h13.5" />
    </svg>
  );
}

/** Carpeta en el árbol: folders (cerrada) u folder-open (expandida). */
export function FolderIcon({ open = false, ...props }) {
  const Icon = open ? IconFolderOpen : IconFolders;
  return <Icon {...props} />;
}