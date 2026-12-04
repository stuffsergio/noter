export const githubUrl = "https://github.com/stuffsergio/noter";

export const landing = {
  hero: {
    title: "one file for more people",
    headline: "Tus ideas, en un lugar tranquilo.",
    copy: "Un editor de notas open source, rápido y bonito. Escribe, organiza y comparte sin distracciones.",
    countLabel: "personas ya están en la lista",
  },
  // Maqueta del editor que se escribe sola en el hero.
  demo: {
    user: "A",
    tree: [
      { name: "Trabajo", open: true, docs: ["Ideas", "Reunión"] },
      { name: "Personal", open: false, docs: ["Notas"] },
    ],
    tabs: ["Ideas", "Reunión", "Notas"],
    activeDoc: "Ideas",
    blocks: [
      { kind: "h1", prefix: "# ", text: "Ideas para el lanzamiento" },
      { kind: "p", text: "La landing tiene que enseñar el editor desde el primer segundo." },
      { kind: "task", prefix: "[ ] ", text: "Grabar el vídeo de la demo", check: true },
      { kind: "task", prefix: "[ ] ", text: "Cerrar los textos de la landing" },
    ],
    saving: "Guardando…",
    saved: "Guardado",
  },
  features: {
    title: "Lo que hace noter por ti.",
    subtitle: "Sin distracciones.",
    problem:
      "Tus notas están repartidas entre apps, chats y papeles. noter las reúne en un solo sitio.",
    items: [
      {
        id: "folders",
        title: "Sistema de carpetas y archivos",
        description:
          "Ordena tus notas en carpetas y encuentra cualquiera al momento. Prueba a abrir carpetas o a buscar una nota.",
      },
      {
        id: "safe",
        title: "Guarda tus notas en un lugar seguro",
        description: "Tus documentos se guardan solos y solo tú decides quién los ve.",
      },
      {
        id: "share",
        title: "Invita y colabora con amigos",
        description: "Comparte un documento y escribid juntos, sin salir de noter.",
      },
    ],
    // Explorador de la tesela de carpetas. Una entrada con `children` es una carpeta.
    // status: "edited" (cambios sin revisar) o "new" (nota nueva); las carpetas que los contienen muestran un punto.
    tree: [
      {
        name: "Trabajo",
        children: [
          { name: "Ideas", status: "edited" },
          { name: "Reunión del lunes" },
          { name: "Presupuesto", status: "new" },
        ],
      },
      {
        name: "Personal",
        children: [{ name: "Viaje a Lisboa", status: "edited" }, { name: "Libros pendientes" }],
      },
      {
        name: "Universidad",
        children: [
          { name: "Historia", children: [{ name: "Apuntes del tema 3", status: "new" }, { name: "Fechas clave" }] },
          { name: "Horario" },
        ],
      },
    ],
    explorer: {
      defaultOpen: ["Trabajo", "Personal"],
      defaultSelected: "Trabajo/Reunión del lunes",
      placeholder: "Buscar notas",
      onlyChanged: "Solo notas con cambios",
      status: {
        edited: { letter: "E", label: "Editada" },
        new: { letter: "N", label: "Nueva" },
      },
      summary: (count) => `${count} notas con cambios`,
      emptyTitle: "Ninguna nota coincide",
      empty: (query) => `No hay ninguna nota que se llame “${query}”.`,
      clear: "Borrar búsqueda",
    },
    privacy: { label: "Visible para", value: "Solo tú" },
    collab: {
      people: [
        // Fotos de Lummi (lummi.ai, uso libre), recortadas a 160 px en public/avatars.
        { id: "ana", name: "Ana", role: "Escribiendo...", src: "/avatars/ana.webp", online: true },
        { id: "leo", name: "Leo", role: "Escribiendo...", src: "/avatars/leo.webp", online: true },
        { id: "marta", name: "Marta", role: "Leyendo", src: "/avatars/marta.webp", online: true },
        { id: "hugo", name: "Hugo", role: "Desconectado", src: "/avatars/hugo.webp", online: false },
      ],
      // Guion de lo que escribe cada persona en la tarjeta de colaboración.
      // type: escribe, erase: borra N caracteres, wait: pausa en ms.
      scripts: {
        Ana: [
          { wait: 400 },
          { type: "El viernes cerramos el plna" },
          { wait: 350 },
          { erase: 2 },
          { type: "an del viaje." },
        ],
        Leo: [
          { wait: 1600 },
          { type: "Yo miro los billetes de tren" },
          { wait: 900 },
          { type: " y el hotel" },
        ],
      },
      present: "en línea",
    },
  },
  commander: {
    title: "¿Cómo usar noter?",
    subtitle: "Cuatro gestos y listo.",
    caption: "Pulsa cada uno para ver qué hace. Para todo lo demás, están los docs.",
    cta: "Ver la documentación",
    typed: "Escribes",
    result: "noter lo convierte en",
    steps: [
      {
        id: "heading",
        key: "#",
        hint: "+ espacio",
        text: "Crea un título.",
        input: "# Reunión del lunes",
      },
      {
        id: "slash",
        key: "/",
        hint: "",
        text: "Abre el menú de comandos.",
        input: "/",
        menu: ["Texto", "Título 1", "Título 2", "Lista", "Tareas", "Cita", "Código"],
      },
      {
        id: "code",
        key: "```",
        hint: "",
        text: "Crea un bloque de código.",
        input: "```",
        sample: { comment: "// lista de la compra", name: "nota", value: '"pan, café"' },
      },
      {
        id: "context",
        key: "clic derecho",
        hint: "",
        text: "Abre el menú de estilo.",
        input: "Clic derecho sobre el texto",
        sample: { before: "Revisar el ", word: "presupuesto", after: " antes del jueves." },
        menu: [
          { label: "Cortar", shortcut: "Ctrl X" },
          { label: "Copiar", shortcut: "Ctrl C" },
          { label: "Pegar", shortcut: "Ctrl V" },
          null,
          { label: "Negrita", shortcut: "Ctrl B" },
          { label: "Cursiva", shortcut: "Ctrl I" },
          { label: "Código en línea", shortcut: "Ctrl E" },
        ],
      },
    ],
  },
  pricing: {
    title: "Gratis.",
    subtitle: "Y open source.",
    caption: "Sin planes de pago ni letra pequeña. El código es de todos.",
    plan: "Todo incluido",
    planNote: "Sin funciones de pago ni límites de documentos.",
    price: "0 €",
    forever: "para siempre",
    includesTitle: "Incluye",
    includes: [
      "Documentos ilimitados",
      "Carpetas y pestañas",
      "Autoguardado",
      "Colaboración, cuando esté disponible",
    ],
    opensourceTitle: "Por ser open source",
    opensource: [
      "Código público y auditable",
      "Sin depender de un proveedor",
      "La comunidad puede proponer mejoras",
      "Puedes alojarlo tú mismo",
    ],
    cta: "Únete a la lista",
    github: "Ver el código en GitHub",
    soon: "Próximamente: IA integrada vía MCP. Tu agente podrá editar documentos contigo.",
  },
  footer: {
    note: "Proyecto open source",
    credits: {
      prefix: "Created by",
      people: [
        { name: "Pablo", url: "https://github.com/Pablo-Borras" },
        { name: "Sergio", url: "https://github.com/stuffsergio" },
      ],
    },
  },
  nav: {
    links: [
      { href: "#features", label: "Qué hace" },
      { href: "#como-usar", label: "Cómo usarlo" },
      { href: "#precio", label: "Precio" },
      { href: "/docs", label: "Docs" },
    ],
    cta: "Únete a la lista",
  },
};
