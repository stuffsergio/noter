import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import {
  addMember,
  createDocumentInvite,
  getDocumentInvite,
  listMembers,
  removeMember,
  revokeDocumentInvite,
  updateDocumentInvite,
  updateMember,
} from "@/services";
import { roleLabel } from "./access";

const selectClass =
  "h-8 rounded-full border-0 bg-surface px-3 text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function byAccess(members) {
  return [...members].sort((a, b) => {
    if (a.role === "owner" && b.role !== "owner") return -1;
    if (b.role === "owner" && a.role !== "owner") return 1;
    return (a.createdAt || "").localeCompare(b.createdAt || "");
  });
}

function inviteUrl(token) {
  return `${window.location.origin}/i/${token}`;
}

export function ShareDialog({ open, documentId, title, canManage, role, onClose, onUpdated }) {
  const push = useToast();
  const inputId = useId();
  const roleId = useId();
  const inviteRoleId = useId();
  const activeKey = open && documentId ? documentId : null;
  const [sessionKey, setSessionKey] = useState(activeKey);
  const [members, setMembers] = useState([]);
  const [listStatus, setListStatus] = useState(activeKey ? "loading" : "idle");
  const [listError, setListError] = useState("");
  const [query, setQuery] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [formStatus, setFormStatus] = useState("idle");
  const [formError, setFormError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [changingId, setChangingId] = useState(null);
  const [removeError, setRemoveError] = useState("");
  const [invite, setInvite] = useState(null);
  const [inviteToken, setInviteToken] = useState("");
  const [inviteStatus, setInviteStatus] = useState("idle");
  const [inviteError, setInviteError] = useState("");
  const [linkRole, setLinkRole] = useState("editor");

  if (activeKey !== sessionKey) {
    setSessionKey(activeKey);
    setQuery("");
    setInviteRole("editor");
    setFormStatus("idle");
    setFormError("");
    setRemoveError("");
    setRemovingId(null);
    setChangingId(null);
    setMembers([]);
    setListStatus(activeKey ? "loading" : "idle");
    setListError("");
    setInvite(null);
    setInviteToken("");
    setInviteStatus("idle");
    setInviteError("");
    setLinkRole("editor");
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

  useEffect(() => {
    if (!activeKey || !canManage) return undefined;
    let live = true;
    getDocumentInvite(activeKey)
      .then((data) => {
        if (!live) return;
        setInvite(data.invite);
        if (data.invite?.role) setLinkRole(data.invite.role);
      })
      .catch((error) => {
        if (!live) return;
        setInviteError(error?.message || "No se ha podido cargar el enlace.");
      });
    return () => {
      live = false;
    };
  }, [activeKey, canManage]);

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
      const payload = value.includes("@") ? { email: value, role: inviteRole } : { username: value, role: inviteRole };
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

  async function onChangeRole(userId, nextRole) {
    if (!canManage || changingId) return;
    setChangingId(userId);
    setRemoveError("");
    try {
      const data = await updateMember(documentId, userId, { role: nextRole });
      setMembers((current) => current.map((item) => (item.user.id === userId ? data.member : item)));
      onUpdated?.();
    } catch (error) {
      setRemoveError(error?.message || "No se ha podido cambiar el acceso.");
    } finally {
      setChangingId(null);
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

  async function onCreateInvite() {
    if (!canManage || inviteStatus === "loading") return;
    setInviteStatus("loading");
    setInviteError("");
    try {
      const data = await createDocumentInvite(documentId, { role: linkRole });
      setInvite({ role: data.invite.role, createdAt: data.invite.createdAt });
      setInviteToken(data.invite.token);
      setLinkRole(data.invite.role);
      setInviteStatus("ready");
    } catch (error) {
      setInviteStatus("error");
      setInviteError(error?.message || "No se ha podido crear el enlace.");
    }
  }

  async function onChangeInviteRole(nextRole) {
    setLinkRole(nextRole);
    if (!invite) return;
    try {
      const data = await updateDocumentInvite(documentId, { role: nextRole });
      setInvite(data.invite);
    } catch (error) {
      setInviteError(error?.message || "No se ha podido cambiar el enlace.");
    }
  }

  async function onCopyInvite() {
    if (!inviteToken) return;
    try {
      await navigator.clipboard.writeText(inviteUrl(inviteToken));
      push({ message: "Enlace copiado.", variant: "success" });
    } catch {
      setInviteError("No se ha podido copiar el enlace.");
    }
  }

  async function onRevokeInvite() {
    if (!canManage || inviteStatus === "loading") return;
    setInviteStatus("loading");
    setInviteError("");
    try {
      await revokeDocumentInvite(documentId);
      setInvite(null);
      setInviteToken("");
      setInviteStatus("idle");
    } catch (error) {
      setInviteStatus("error");
      setInviteError(error?.message || "No se ha podido revocar el enlace.");
    }
  }

  const showForm = canManage;
  const people = byAccess(members);
  const guestCopy =
    role === "viewer"
      ? "Puedes leer este documento. Solo quien lo creó puede compartir."
      : "Puedes editar este documento. Solo quien lo creó puede compartir.";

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
          <label className="mt-1 flex items-center justify-between gap-3 text-sm text-muted" htmlFor={roleId}>
            Acceso
            <select
              id={roleId}
              className={selectClass}
              value={inviteRole}
              disabled={formStatus === "loading"}
              onChange={(event) => setInviteRole(event.target.value)}
            >
              <option value="editor">Editor</option>
              <option value="viewer">Solo lectura</option>
            </select>
          </label>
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
        <p>{guestCopy}</p>
      )}

      {showForm ? (
        <div className="mt-6">
          <p className="text-sm text-muted">Enlace de invitación</p>
          <div className="mt-2 flex flex-col gap-2">
            <label className="flex items-center justify-between gap-3 text-sm text-muted" htmlFor={inviteRoleId}>
              Quien entre podrá
              <select
                id={inviteRoleId}
                className={selectClass}
                value={linkRole}
                onChange={(event) => onChangeInviteRole(event.target.value)}
              >
                <option value="editor">Editor</option>
                <option value="viewer">Solo lectura</option>
              </select>
            </label>
            {inviteToken ? (
              <div className="flex h-12 items-center gap-2 rounded-full bg-surface pr-1.5 pl-4">
                <p className="min-w-0 flex-1 truncate text-sm text-ink">{inviteUrl(inviteToken)}</p>
                <Button type="button" size="sm" onClick={onCopyInvite}>
                  Copiar
                </Button>
              </div>
            ) : invite ? (
              <p className="text-sm text-muted">
                Hay un enlace activo. Crea uno nuevo para copiarlo; el anterior dejará de funcionar.
              </p>
            ) : (
              <p className="text-sm text-muted">Cualquiera con el enlace y una cuenta podrá unirse.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" disabled={inviteStatus === "loading"} onClick={onCreateInvite}>
                {inviteStatus === "loading" ? <Loader label="Creando enlace" /> : invite ? "Crear enlace nuevo" : "Crear enlace"}
              </Button>
              {invite ? (
                <Button type="button" size="sm" variant="ghost" disabled={inviteStatus === "loading"} onClick={onRevokeInvite}>
                  Revocar enlace
                </Button>
              ) : null}
            </div>
            {inviteError ? (
              <p role="alert" className="text-sm text-danger">
                {inviteError}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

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
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-surface font-sans text-sm text-ink"
                  >
                    {(member.user.name || "?").trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink">{member.user.name}</p>
                    <p className="truncate text-sm text-muted">@{member.user.username}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {canManage && !ownerRow ? (
                      <select
                        aria-label={`Acceso de ${member.user.name}`}
                        className={selectClass}
                        value={member.role === "viewer" ? "viewer" : "editor"}
                        disabled={changingId === member.user.id || Boolean(removingId)}
                        onChange={(event) => onChangeRole(member.user.id, event.target.value)}
                      >
                        <option value="editor">Editor</option>
                        <option value="viewer">Solo lectura</option>
                      </select>
                    ) : (
                      <span className="text-sm text-muted">{roleLabel(member.role)}</span>
                    )}
                    {canManage && !ownerRow ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-3"
                        disabled={Boolean(removingId)}
                        onClick={() => onRemove(member.user.id)}
                      >
                        {removingId === member.user.id ? <Loader label="Quitando" /> : "Quitar acceso"}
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
