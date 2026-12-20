import { z } from "zod";
import { AppError } from "./errors.js";

const nameMessage = "El nombre debe tener entre 1 y 50 caracteres.";
const usernameMessage = "Usa de 3 a 30 caracteres: letras minúsculas, números, _ o -.";
const emailMessage = "Introduce un email válido.";
const passwordMessage = "La contraseña debe tener entre 8 y 128 caracteres.";
const folderNameMessage = "El nombre debe tener entre 1 y 100 caracteres.";
const titleMessage = "El título debe tener entre 1 y 100 caracteres.";
const idMessage = "El identificador no es válido.";
const positionMessage = "La posición debe ser un número entero.";
const contentMessage = "El contenido no es válido.";

const emailSchema = z
  .string({ required_error: emailMessage, invalid_type_error: emailMessage })
  .trim()
  .toLowerCase()
  .min(1, emailMessage)
  .max(254, emailMessage)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, emailMessage);

const usernameSchema = z
  .string({ required_error: usernameMessage, invalid_type_error: usernameMessage })
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_-]{3,30}$/, usernameMessage);

const parentIdSchema = z.union([z.string().uuid(idMessage), z.null()], {
  errorMap: () => ({ message: idMessage }),
});

const positionSchema = z
  .number({ invalid_type_error: positionMessage })
  .int(positionMessage);

const contentSchema = z.custom<Record<string, unknown>>(
  (value) =>
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    (value as { type?: unknown }).type === "doc",
  { message: contentMessage },
);

export const registerSchema = z.object({
  name: z
    .string({ required_error: nameMessage, invalid_type_error: nameMessage })
    .trim()
    .min(1, nameMessage)
    .max(50, nameMessage),
  username: usernameSchema,
  email: emailSchema,
  password: z
    .string({ required_error: passwordMessage, invalid_type_error: passwordMessage })
    .min(8, passwordMessage)
    .max(128, passwordMessage),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: emailMessage, invalid_type_error: emailMessage })
    .trim()
    .toLowerCase(),
  password: z.string({
    required_error: passwordMessage,
    invalid_type_error: passwordMessage,
  }),
});

export const updateUserSchema = z
  .object({
    name: z
      .string({ invalid_type_error: nameMessage })
      .trim()
      .min(1, nameMessage)
      .max(50, nameMessage)
      .optional(),
    username: usernameSchema.optional(),
  })
  .refine((value) => value.name !== undefined || value.username !== undefined, {
    message: "Debes enviar al menos un campo.",
  });

export const createFolderSchema = z.object({
  name: z
    .string({ required_error: folderNameMessage, invalid_type_error: folderNameMessage })
    .trim()
    .min(1, folderNameMessage)
    .max(100, folderNameMessage),
  parentId: parentIdSchema.optional(),
});

export const updateFolderSchema = z
  .object({
    name: z
      .string({ invalid_type_error: folderNameMessage })
      .trim()
      .min(1, folderNameMessage)
      .max(100, folderNameMessage)
      .optional(),
    parentId: parentIdSchema.optional(),
    position: positionSchema.optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined || value.parentId !== undefined || value.position !== undefined,
    { message: "Debes enviar al menos un campo." },
  );

export const createDocumentSchema = z.object({
  title: z
    .string({ invalid_type_error: titleMessage })
    .trim()
    .min(1, titleMessage)
    .max(100, titleMessage)
    .optional(),
  folderId: parentIdSchema.optional(),
});

const shareNeedsOneMessage = "Indica un usuario o un email.";
const shareNeedsOnlyOneMessage = "Indica un usuario o un email, no los dos.";
const memberRoleMessage = "El acceso debe ser de editor o de solo lectura.";

export const memberRoleSchema = z.enum(["editor", "viewer"], {
  errorMap: () => ({ message: memberRoleMessage }),
});

export const addDocumentMemberSchema = z
  .object({
    username: z.string({ invalid_type_error: usernameMessage }).optional(),
    email: z.string({ invalid_type_error: emailMessage }).optional(),
    role: memberRoleSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const hasUsername = value.username !== undefined;
    const hasEmail = value.email !== undefined;
    if (hasUsername && hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: shareNeedsOnlyOneMessage,
        path: ["username"],
      });
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: shareNeedsOnlyOneMessage,
        path: ["email"],
      });
      return;
    }
    if (!hasUsername && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: shareNeedsOneMessage,
      });
      return;
    }
    if (hasUsername) {
      const parsed = usernameSchema.safeParse(value.username);
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: parsed.error.issues[0]?.message ?? usernameMessage,
          path: ["username"],
        });
      }
      return;
    }
    const parsed = emailSchema.safeParse(value.email);
    if (!parsed.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: parsed.error.issues[0]?.message ?? emailMessage,
        path: ["email"],
      });
    }
  })
  .transform((value) => {
    const role = value.role ?? "editor";
    if (value.username !== undefined && value.email === undefined) {
      return { username: value.username.trim().toLowerCase(), role };
    }
    return { email: (value.email ?? "").trim().toLowerCase(), role };
  });

export const updateDocumentMemberSchema = z.object({
  role: memberRoleSchema,
});

export const documentInviteSchema = z.object({
  role: memberRoleSchema.optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z
      .string({ invalid_type_error: titleMessage })
      .trim()
      .min(1, titleMessage)
      .max(100, titleMessage)
      .optional(),
    folderId: parentIdSchema.optional(),
    position: positionSchema.optional(),
    content: contentSchema.optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.folderId !== undefined ||
      value.position !== undefined ||
      value.content !== undefined,
    { message: "Debes enviar al menos un campo." },
  );

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  if (body !== undefined && (typeof body !== "object" || body === null || Array.isArray(body))) {
    throw new AppError(400, "VALIDATION_ERROR", "Revisa los campos.");
  }

  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  let formMessage: string | undefined;
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === "string") {
      if (!fields[key]) fields[key] = issue.message;
    } else if (!formMessage) {
      formMessage = issue.message;
    }
  }

  if (Object.keys(fields).length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", formMessage ?? "Revisa los campos.");
  }

  if (Object.keys(fields).length === 1 && fields.content) {
    throw new AppError(400, "VALIDATION_ERROR", fields.content, fields);
  }

  throw new AppError(400, "VALIDATION_ERROR", "Revisa los campos.", fields);
}

export function parseWaitlistEmail(body: unknown) {
  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as { email?: unknown })
      : {};
  const result = emailSchema.safeParse(record.email);
  if (!result.success) {
    throw new AppError(400, "INVALID_EMAIL", "Introduce un email válido.");
  }
  return result.data;
}

export function readConfirmation(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "";
  const confirmation = (body as { confirmation?: unknown }).confirmation;
  return typeof confirmation === "string" ? confirmation : "";
}

const uuidSchema = z.string().uuid();

export function requireResourceId(value: string, message: string) {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) throw new AppError(404, "NOT_FOUND", message);
  return parsed.data;
}

const inviteTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,128}$/);

export function requireInviteToken(value: string, message: string) {
  const parsed = inviteTokenSchema.safeParse(value);
  if (!parsed.success) throw new AppError(404, "NOT_FOUND", message);
  return parsed.data;
}

export function normalizeUsernameQuery(value: unknown) {
  if (typeof value !== "string") return null;
  const username = value.trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) return null;
  return username;
}
