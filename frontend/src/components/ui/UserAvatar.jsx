import { cn } from "@/lib/cn";

// Avatar de una persona con el estilo del grupo de avatares de la landing (AvatarStack): círculo blanco con
// un aro blanco, la foto si la hay o las iniciales en gris oscuro, y un punto verde si `online`.
function initials(name) {
  return (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export function UserAvatar({ name, src, online = false, size = 32, className }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <span
        style={{ width: size, height: size, fontSize: size * 0.34 }}
        className={cn(
          "grid place-items-center overflow-hidden rounded-full bg-bg font-medium text-ink/70 ring-2 ring-bg select-none",
          className,
        )}
      >
        {src ? <img src={src} alt="" draggable={false} decoding="async" className="size-full object-cover" /> : initials(name)}
      </span>
      {online ? (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 rounded-full bg-success ring-[1.5px] ring-bg"
          style={{ width: Math.round(size * 0.26), height: Math.round(size * 0.26) }}
        />
      ) : null}
    </span>
  );
}
