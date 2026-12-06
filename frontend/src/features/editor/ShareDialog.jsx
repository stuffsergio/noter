import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { addMember, listMembers, removeMember } from "@/services";

function byAccess(members) {
  return [...members].sort((a, b) => {
    if (a.role === "owner" && b.role !== "owner") return -1;
    if (b.role === "owner" && a.role !== "owner") return 1;
    return (a.createdAt || "").localeCompare(b.createdAt || "");
  });
}

export function ShareDialog({ open, documentId, title, canManage, onClose, onUpdated }) {
  const push = useToast();
  const inputId = useId();
  const activeKey = open && documentId ? documentId : null;
  const [sessionKey, setSessionKey] = useState(activeKey);
  const [members, setMembers] = useState([]);
  const [listStatus, setListStatus] = useState(activeKey ? "loading" : "idle");
  const [listError, setListError] = useState("");
  const [query, setQuery] = useState("");
  const [formStatus, setFormStatus] = useState("idle");
  const [formError, setFormError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [removeError, setRemoveError] = useState("");

  if (activeKey !== sessionKey) {
    setSessionKey(activeKey);
    setQuery("");
    setFormStatus("idle");
    setFormError("");
    setRemoveError("");
    setRemovingId(null);
    setMembers([]);
    setListStatus(activeKey ? "loading" : "idle");
    setListError("");
  }

  useEffect(() => {
    if (!activeKey) return undefined;
    let live = true;
    listMembers(activeKey)
      .then((data) => {
        if (!live) return;
        const incoming = data.members ?? [];
        setMembers((current) => {
          const extra = current.filter((member) => !incoming.some((item) => item.user.id === member.user.id));
          return [...incoming, ...extra];
        });
        setListStatus("ready");
      })
      .catch((error) => {
        if (!live) return;
        setListStatus("error");
        setListError(error?.message || "No se ha podido cargar quién tiene acceso.");
      });
    return () => {
      live = false;
    };
  }, [activeKey]);

  async function onAdd(event) {
    event.preventDefault();
    if (!canManage) return;
    const value = query.trim();
    if (!value) {
      setFormStatus("error");
      setFormError("Escribe un usuario o un email.");
      return;
    }
    setFormStatus("loading");
    setFormError("");
    try {
      const payload = value.includes("@") ? { email: value } : { username: value };
      const data = await addMember(documentId, payload);
      const member = data.member;
      setMembers((current) => {
        if (current.some((item) => item.user.id === member.user.id)) {
          return current.map((item) => (item.user.id === member.user.id ? member : item));
        }
        return [...current, member];
      });
      setQuery("");
      setFormStatus("success");
      onUpdated?.();
      push({ message: `Compartido con ${member.user.name}.`, variant: "success" });
    } catch (error) {
      setFormStatus("error");
      setFormError(error?.message || "No se ha podido compartir.");
    }
  }

  async function onRemove(userId) {
    if (!canManage || removingId) return;
    setRemovingId(userId);
    setRemoveError("");
    try {
      await removeMember(documentId, userId);
      setMembers((current) => current.filter((member) => member.user.id !== userId));
      onUpdated?.();
      setFormStatus((status) => (status === "error" ? "idle" : status));
      setFormError("");
    } catch (error) {
      setRemoveError(error?.message || "No se ha podido quitar el acceso.");
    } finally {
      setRemovingId(null);
    }
  }

  const showForm = canManage;
  const people = byAccess(members);

  return (
    <Modal open={open} animated title={`Compartir «${title || "Sin título"}»`} onClose={onClose}>
      {showForm ? (
        <form className="flex flex-col gap-2" onSubmit={onAdd}>
          <label className="text-sm text-muted" htmlFor={inputId}>
            Usuario o email
          </label>
          {/* Campo en píldora con el botón dentro, como el de la lista de espera de la landing. */}
          <div className="flex h-12 items-center gap-2 rounded-full bg-surface pr-1.5 pl-4 transition-shadow duration-150 focus-within:shadow-[inset_0_0_0_1px_rgba(5,5,5,0.2)]">
            <Input
              id={inputId}
              className="h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-[15px] focus-visible:outline-none"
              style={{ outline: "none" }}
              value={query}
              placeholder="usuario o ana@email.com"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              disabled={formStatus === "loading"}
              onChange={(event) => {
                setQuery(event.target.value);
                if (formStatus !== "loading") {
                  setFormStatus("idle");
                  setFormError("");
                }
              }}
            />
            <Button type="submit" size="sm" disabled={formStatus === "loading"}>
              {formStatus === "loading" ? <Loader label="Añadiendo" /> : "Añadir"}
            </Button>
          </div>
          {formStatus === "error" ? (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          ) : null}
          {formStatus === "success" ? (
            <p role="status" className="text-sm text-success">
              Acceso añadido.
            </p>
          ) : null}
        </form>
      ) : (
        <p>Puedes editar este documento. Solo quien lo creó puede compartir.</p>
      )}

      <div className="mt-6">
        <p className="text-sm text-muted">Personas con acceso</p>
        {listStatus === "loading" ? (
          <div className="mt-3">
            <Loader label="Cargando personas" />
          </div>
        ) : null}
        {listStatus === "error" ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {listError}
          </p>
        ) : null}
        {removeError ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {removeError}
          </p>
        ) : null}
        {listStatus === "ready" ? (
          <ul className="mt-2 flex flex-col gap-1">
            {people.map((member) => {
              const ownerRow = member.role === "owner";
              return (
                <li key={member.user.id} className="flex items-center gap-3 py-1.5">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-surface font-display text-sm text-ink"
                  >
                    {(member.user.name || "?").trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink">{member.user.name}</p>
                    <p className="truncate text-sm text-muted">@{member.user.username}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm text-muted">{ownerRow ? "Puede gestionar" : "Puede editar"}</span>
                    {canManage && !ownerRow ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3"
                        disabled={Boolean(removingId)}
                        onClick={() => onRemove(member.user.id)}
                      >
                        {removingId === member.user.id ? <Loader label="Quitando" /> : "Quitar"}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </Modal>
  );
}
