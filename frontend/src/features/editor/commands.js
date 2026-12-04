export const SLASH_COMMANDS = [
  {
    id: "text",
    label: "Texto",
    aliases: ["texto", "parrafo"],
    apply: (chain) => chain.setParagraph(),
  },
  {
    id: "h1",
    label: "Título 1",
    aliases: ["titulo", "h1"],
    apply: (chain) => chain.setHeading({ level: 1 }),
  },
  {
    id: "h2",
    label: "Título 2",
    aliases: ["titulo", "h2"],
    apply: (chain) => chain.setHeading({ level: 2 }),
  },
  {
    id: "h3",
    label: "Título 3",
    aliases: ["titulo", "h3"],
    apply: (chain) => chain.setHeading({ level: 3 }),
  },
  {
    id: "bullet",
    label: "Lista",
    aliases: ["lista", "vineta"],
    apply: (chain) => chain.toggleBulletList(),
  },
  {
    id: "ordered",
    label: "Lista numerada",
    aliases: ["numerada", "ordenada"],
    apply: (chain) => chain.toggleOrderedList(),
  },
  {
    id: "task",
    label: "Tareas",
    aliases: ["tarea", "checkbox"],
    apply: (chain) => chain.toggleTaskList(),
  },
  {
    id: "quote",
    label: "Cita",
    aliases: ["cita", "quote"],
    apply: (chain) => chain.toggleBlockquote(),
  },
  {
    id: "code",
    label: "Código",
    aliases: ["codigo", "code"],
    apply: (chain) => chain.toggleCodeBlock(),
  },
  {
    id: "rule",
    label: "Separador",
    aliases: ["separador", "linea"],
    apply: (chain) => chain.setHorizontalRule(),
  },
];

function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function filterSlashCommands(query) {
  const needle = normalize(query.trim());
  if (!needle) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter((command) => {
    const label = normalize(command.label);
    return label.includes(needle) || command.aliases.some((alias) => alias.includes(needle));
  });
}

export function runSlashCommand(editor, command, range) {
  let chain = editor.chain().focus();
  if (range) chain = chain.deleteRange(range);
  return command.apply(chain).run();
}
