export function GithubIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.71.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.6.69.49A10.04 10.04 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

export function MenuIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" {...props}>
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" {...props}>
      <path d="M5 12.5 9.2 17 19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Stroke({ children, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SidebarIcon(props) {
  return (
    <Stroke {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M9.5 4.5v15" />
    </Stroke>
  );
}

export function FolderIcon(props) {
  return (
    <Stroke {...props}>
      <path d="M3.5 8.5v-1a2 2 0 0 1 2-2h3.6l2 2h7.4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />
    </Stroke>
  );
}

export function FileIcon(props) {
  return (
    <Stroke {...props}>
      <path d="M7 3.5h6.5l4 4V18.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M13.5 3.5v4h4M8.5 12.5h7M8.5 16h5" />
    </Stroke>
  );
}

export function ChevronIcon(props) {
  return (
    <Stroke {...props}>
      <path d="m9 6 6 6-6 6" />
    </Stroke>
  );
}

export function SearchIcon(props) {
  return (
    <Stroke {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.2-4.2" />
    </Stroke>
  );
}

export function FilterIcon(props) {
  return (
    <Stroke {...props}>
      <path d="M4.5 5.5h15l-5.8 7v5.2l-3.4 1.8v-7Z" />
    </Stroke>
  );
}

export function PlusIcon(props) {
  return (
    <Stroke {...props}>
      <path d="M12 5v14M5 12h14" />
    </Stroke>
  );
}

export function LockIcon(props) {
  return (
    <Stroke {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </Stroke>
  );
}

// Dos personas: documento compartido.
export function UsersIcon(props) {
  return (
    <Stroke {...props}>
      <circle cx="9.5" cy="8.5" r="3.5" />
      <path d="M3.5 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
      <path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M17.8 14.8c1.5.7 2.4 2.2 2.7 4.7" />
    </Stroke>
  );
}

export function CloudCheckIcon(props) {
  return (
    <Stroke {...props}>
      <path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4.5 4.5 0 0 1-.5 9Z" />
      <path d="m9.5 13.8 1.8 1.8 3.5-3.6" />
    </Stroke>
  );
}

export function CursorIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M5 3.2 19 10l-6.2 1.8L9.9 18Z" />
    </svg>
  );
}

export function SidebarLeftIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="2" />
      <line x1="6" y1="2.75" x2="6" y2="13.25" />
    </svg>
  );
}

export function EditIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M10.957 3.457 L12.543 5.043 C12.933 5.433 12.933 6.067 12.543 6.457 L5.793 13.207 C5.605 13.395 5.351 13.5 5.086 13.5 L2.5 13.5 L2.5 10.914 C2.5 10.649 2.605 10.395 2.793 10.207 L9.543 3.457 C9.933 3.067 10.567 3.067 10.957 3.457 Z" />
      <line x1="8.75" y1="4.25" x2="11.75" y2="7.25" />
    </svg>
  );
}

export function MoreHorizontalIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="3" cy="8" r="1.25" fill="currentColor" fillRule="evenodd" stroke="none" />
      <circle cx="8" cy="8" r="1.25" fill="currentColor" fillRule="evenodd" stroke="none" />
      <circle cx="13" cy="8" r="1.25" fill="currentColor" fillRule="evenodd" stroke="none" />
    </svg>
  );
}

export function FilePlusIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M5.25 2 L9 2 L12.75 5.75 L12.75 12 C12.75 13.105 11.855 14 10.75 14 L5.25 14 C4.145 14 3.25 13.105 3.25 12 L3.25 4 C3.25 2.895 4.145 2 5.25 2 Z" />
      <path d="M9 2 L9 4.75 C9 5.302 9.448 5.75 10 5.75 L12.75 5.75" />
      <line x1="8" y1="7.75" x2="8" y2="11.75" />
      <line x1="6" y1="9.75" x2="10" y2="9.75" />
    </svg>
  );
}

export function FolderPlusIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M7.5 12.75 L4.25 12.75 C3.145 12.75 2.25 11.855 2.25 10.75 L2.25 5.25 C2.25 4.145 3.145 3.25 4.25 3.25 L5.33 3.25 C5.914 3.25 6.469 3.505 6.849 3.948 L7.151 4.302 C7.531 4.745 8.086 5 8.67 5 L12.5 5 C13.19 5 13.75 5.56 13.75 6.25 L13.75 7.5" />
      <line x1="11.75" y1="9.75" x2="11.75" y2="13.75" />
      <line x1="9.75" y1="11.75" x2="13.75" y2="11.75" />
    </svg>
  );
}

export function SettingsIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M6.663 3.269 L6.631 2.646 C6.611 2.246 6.93 1.91 7.33 1.91 L8.67 1.91 C9.07 1.91 9.389 2.246 9.369 2.646 L9.337 3.269 C9.324 3.532 9.459 3.779 9.686 3.911 L10.698 4.495 C10.926 4.626 11.208 4.619 11.428 4.476 L11.953 4.137 C12.289 3.92 12.739 4.028 12.939 4.375 L13.609 5.535 C13.809 5.882 13.678 6.326 13.322 6.508 L12.766 6.793 C12.532 6.912 12.385 7.153 12.385 7.416 L12.385 8.584 C12.385 8.847 12.532 9.088 12.766 9.207 L13.322 9.492 C13.678 9.674 13.809 10.118 13.609 10.465 L12.939 11.625 C12.739 11.972 12.289 12.08 11.953 11.863 L11.428 11.524 C11.208 11.381 10.926 11.374 10.698 11.505 L9.686 12.089 C9.459 12.221 9.324 12.468 9.337 12.731 L9.369 13.354 C9.389 13.754 9.07 14.09 8.67 14.09 L7.33 14.09 C6.93 14.09 6.611 13.754 6.631 13.354 L6.663 12.731 C6.676 12.468 6.541 12.221 6.314 12.089 L5.302 11.505 C5.074 11.374 4.792 11.381 4.572 11.524 L4.047 11.863 C3.711 12.08 3.261 11.972 3.061 11.625 L2.391 10.465 C2.191 10.118 2.322 9.674 2.678 9.492 L3.234 9.207 C3.468 9.088 3.615 8.847 3.615 8.584 L3.615 7.416 C3.615 7.153 3.468 6.912 3.234 6.793 L2.678 6.508 C2.322 6.326 2.191 5.882 2.391 5.535 L3.061 4.375 C3.261 4.028 3.711 3.92 4.047 4.137 L4.572 4.476 C4.792 4.619 5.074 4.626 5.302 4.495 L6.314 3.911 C6.541 3.779 6.676 3.532 6.663 3.269 Z" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}

export function ArrowLeftIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <g transform="rotate(180 8 8)">
        <line x1="2.75" y1="8" x2="13.25" y2="8" />
        <path d="M8.5 3.25 L13.25 8 L8.5 12.75" />
      </g>
    </svg>
  );
}

export function ArrowRightIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.75" y1="8" x2="13.25" y2="8" />
      <path d="M8.5 3.25 L13.25 8 L8.5 12.75" />
    </svg>
  );
}

export function UndoIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M2.75 6.5 H9.75 A3.5 3.5 0 0 1 9.75 13.5 H6.25" />
      <path d="M6 3.25 L2.75 6.5 L6 9.75" />
    </svg>
  );
}

export function RedoIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M13.25 6.5 H6.25 A3.5 3.5 0 0 0 6.25 13.5 H9.75" />
      <path d="M10 3.25 L13.25 6.5 L10 9.75" />
    </svg>
  );
}

export function BoldIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4.25 2.75 H8.75 A2.625 2.625 0 0 1 8.75 8 H4.25 Z" />
      <path d="M4.25 8 H9.5 A2.625 2.625 0 0 1 9.5 13.25 H4.25 Z" />
    </svg>
  );
}

export function ItalicIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="7" y1="2.75" x2="12" y2="2.75" />
      <line x1="4" y1="13.25" x2="9" y2="13.25" />
      <line x1="9.5" y1="2.75" x2="6.5" y2="13.25" />
    </svg>
  );
}

export function UnderlineIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4.25 2.25 V7 A3.75 3.75 0 0 0 11.75 7 V2.25" />
      <line x1="3.25" y1="13.75" x2="12.75" y2="13.75" />
    </svg>
  );
}

export function StrikethroughIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M11.75 2.75 H6.75 A2.375 2.375 0 0 0 4.375 5.125" />
      <path d="M9.25 8 A2.625 2.625 0 0 1 9.25 13.25 H4.25" />
      <line x1="2.25" y1="8" x2="13.75" y2="8" />
    </svg>
  );
}

export function CodeIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M5.25 4 L1.75 8 L5.25 12" />
      <path d="M10.75 4 L14.25 8 L10.75 12" />
      <line x1="9.25" y1="2.75" x2="6.75" y2="13.25" />
    </svg>
  );
}

export function Heading1Icon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.25" y1="3" x2="2.25" y2="13" />
      <line x1="7.25" y1="3" x2="7.25" y2="13" />
      <line x1="2.25" y1="8" x2="7.25" y2="8" />
      <path d="M10.5 9.75 L12.5 8.25 L12.5 13" />
    </svg>
  );
}

export function Heading2Icon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.25" y1="3" x2="2.25" y2="13" />
      <line x1="7.25" y1="3" x2="7.25" y2="13" />
      <line x1="2.25" y1="8" x2="7.25" y2="8" />
      <path d="M10.25 9.5 A1.625 1.625 0 0 1 13.5 9.5 C13.5 10.6 12.5 11.3 10.25 13 H13.5" />
    </svg>
  );
}

export function Heading3Icon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.25" y1="3" x2="2.25" y2="13" />
      <line x1="7.25" y1="3" x2="7.25" y2="13" />
      <line x1="2.25" y1="8" x2="7.25" y2="8" />
      <path d="M10.25 8 H13.5 L11.5 10.25 A1.5 1.5 0 1 1 10.44 12.81" />
    </svg>
  );
}

export function ListBulletIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="2.75" cy="3.25" r="0.55" fill="currentColor" stroke="none" />
      <circle cx="2.75" cy="9.625" r="0.55" fill="currentColor" stroke="none" />
      <line x1="5.5" y1="3.25" x2="13.75" y2="3.25" />
      <line x1="5.5" y1="6.375" x2="11" y2="6.375" />
      <line x1="5.5" y1="9.625" x2="13.75" y2="9.625" />
      <line x1="5.5" y1="12.75" x2="10" y2="12.75" />
    </svg>
  );
}

export function ListOrderedIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.25" y1="3.25" x2="3.75" y2="3.25" />
      <line x1="2.25" y1="6.375" x2="3.75" y2="6.375" />
      <line x1="2.25" y1="9.625" x2="3.75" y2="9.625" />
      <line x1="2.25" y1="12.75" x2="3.75" y2="12.75" />
      <line x1="6.75" y1="3.25" x2="13.75" y2="3.25" />
      <line x1="6.75" y1="6.375" x2="13.75" y2="6.375" />
      <line x1="6.75" y1="9.625" x2="13.75" y2="9.625" />
      <line x1="6.75" y1="12.75" x2="13.75" y2="12.75" />
    </svg>
  );
}

export function ListTodoIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="2" y="3.25" width="3.5" height="3.5" rx="0.8" />
      <path d="M2 11.25 L3.5 12.75 L6 10" />
      <line x1="8.25" y1="3.25" x2="13.75" y2="3.25" />
      <line x1="8.25" y1="6.375" x2="11.75" y2="6.375" />
      <line x1="8.25" y1="9.625" x2="13.75" y2="9.625" />
      <line x1="8.25" y1="12.75" x2="11.75" y2="12.75" />
    </svg>
  );
}

export function BlockquoteIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.5" y1="2.5" x2="2.5" y2="13.5" />
      <line x1="6.5" y1="4" x2="13.75" y2="4" />
      <line x1="6.5" y1="8" x2="13.75" y2="8" />
      <line x1="6.5" y1="12" x2="10.5" y2="12" />
    </svg>
  );
}

export function HorizontalRuleIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <line x1="2.25" y1="3.25" x2="11.25" y2="3.25" />
      <rect x="1.75" y="7.375" width="12.5" height="1.25" rx="0.6" />
      <line x1="2.25" y1="12.75" x2="9" y2="12.75" />
    </svg>
  );
}

export function LinkIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <g transform="rotate(-45 8 8)">
        <path d="M7 5.75 H4.75 A2.25 2.25 0 0 0 4.75 10.25 H7" />
        <path d="M9 5.75 H11.25 A2.25 2.25 0 0 1 11.25 10.25 H9" />
        <line x1="5.75" y1="8" x2="10.25" y2="8" />
      </g>
    </svg>
  );
}

export function KeyboardHideIcon(props) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.07" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="1.75" y="2" width="12.5" height="7.75" rx="2" />
      <circle cx="4.75" cy="4.5" r="0.55" fill="currentColor" stroke="none" />
      <circle cx="8" cy="4.5" r="0.55" fill="currentColor" stroke="none" />
      <circle cx="11.25" cy="4.5" r="0.55" fill="currentColor" stroke="none" />
      <line x1="5.25" y1="7.25" x2="10.75" y2="7.25" />
      <path d="M5.75 12 L8 14 L10.25 12" />
    </svg>
  );
}
