export const githubUrl = "https://github.com/stuffsergio/noter";

// Menús del editor, compartidos por "Cómo usar" y la demo del hero.
const slashMenu = ["Texto", "Título 1", "Título 2", "Lista", "Tareas", "Cita", "Código"];
const contextMenu = [
  { label: "Cortar", shortcut: "Ctrl X" },
  { label: "Copiar", shortcut: "Ctrl C" },
  { label: "Pegar", shortcut: "Ctrl V" },
  null,
  { label: "Negrita", shortcut: "Ctrl B" },
  { label: "Cursiva", shortcut: "Ctrl I" },
  { label: "Código en línea", shortcut: "Ctrl E" },
];

export const landing = {
  hero: {
    // Cada elemento es una línea del titular.
    title: ["Una nota.", "Todo tu equipo dentro."],
    headline: "Tus ideas, en un lugar tranquilo.",
    copy: "Un editor de notas open source, rápido y bonito. Escribe, organiza y comparte sin distracciones.",
    countLabel: "personas ya están en la lista",
    waitlist: {
      placeholder: "tu@email.com",
      button: "Entrar en la lista",
      loading: "Enviando",
      success: "¡Listo! Te avisaremos en {email}.",
      error: "Algo ha fallado. Inténtalo de nuevo.",
      errors: {
        INVALID_EMAIL: "Introduce un email válido.",
        ALREADY_REGISTERED: "Este email ya está en la lista.",
        RATE_LIMITED: "Demasiados intentos. Prueba de nuevo en un minuto.",
      },
    },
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
    // Bloques que se escriben solos al cargar la página.
    blocks: [
      { id: "i1", kind: "h1", prefix: "# ", text: "Ideas para el lanzamiento" },
      { id: "i2", kind: "p", text: "La landing tiene que enseñar el editor desde el primer segundo." },
      { id: "i3", kind: "task", prefix: "[ ] ", text: "Grabar el vídeo de la demo", check: true },
      { id: "i4", kind: "task", prefix: "[ ] ", text: "Cerrar los textos de la landing" },
    ],
    saving: "Guardando…",
    saved: "Guardado",
    slashMenu,
    contextMenu,
    // Contenido inicial de las otras notas de la demo.
    docs: {
      Reunión: [
        { id: "r1", kind: "h1", text: "Reunión del lunes" },
        { id: "r2", kind: "p", text: "Revisar el presupuesto antes del jueves." },
      ],
      Notas: [{ id: "n1", kind: "h1", text: "Para el finde" }],
    },
    // Demo guiada por scroll en el hero. Cada paso ocupa una parte del scroll proporcional a `w`.
    // do: check (marca una tarea), slash (abre el menú / y elige `pick`), type (escribe un bloque;
    // con `by` lo escribe otra persona), open (cambia de nota), bold (selecciona `word` y le da negrita
    // con el clic derecho), join (entra otra persona a la nota), pause.
    // `scene` elige la leyenda que se ve bajo la ventana.
    scenes: [
      "Escribe con atajos de Markdown y el menú /.",
      "Cambia de nota y da formato con un clic derecho.",
      "Comparte la nota y escribid a la vez.",
    ],
    story: [
      { scene: 0, do: "check", doc: "Ideas", id: "i4", w: 1 },
      { scene: 0, do: "slash", doc: "Ideas", pick: "Cita", w: 2 },
      { scene: 0, do: "type", doc: "Ideas", block: { id: "i5", kind: "quote", text: "Menos pantallas, más ideas." }, w: 2 },
      { scene: 0, do: "pause", w: 0.6 },
      { scene: 1, do: "open", doc: "Reunión", w: 1.2 },
      { scene: 1, do: "bold", doc: "Reunión", id: "r2", word: "presupuesto", w: 2.4 },
      {
        scene: 1,
        do: "type",
        doc: "Reunión",
        block: { id: "r3", kind: "task", prefix: "[ ] ", text: "Mandar el acta al equipo" },
        w: 1.8,
      },
      { scene: 1, do: "pause", w: 0.6 },
      { scene: 2, do: "open", doc: "Notas", w: 1.2 },
      {
        scene: 2,
        do: "type",
        doc: "Notas",
        block: { id: "n2", kind: "code", prefix: "```", text: '// lista de la compra\nconst cesta = ["pan", "café"];' },
        w: 2.4,
      },
      { scene: 2, do: "join", person: "ana", w: 1 },
      {
        scene: 2,
        do: "type",
        doc: "Notas",
        by: "ana",
        block: { id: "n3", kind: "p", text: "Yo añado fruta y leche." },
        w: 2,
      },
      { scene: 2, do: "pause", w: 1 },
    ],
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
        menu: slashMenu,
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
        menu: contextMenu,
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
  faq: {
    title: "Preguntas frecuentes.",
    subtitle: "Y sus respuestas.",
    caption: "Lo que más nos preguntan sobre noter. Si falta algo, escríbenos en GitHub.",
    items: [
      {
        question: "¿noter es gratis de verdad?",
        answer: "Sí. Todo está incluido, sin planes de pago ni límite de documentos.",
      },
      {
        question: "¿Qué significa que sea open source?",
        answer:
          "Que el código está publicado en GitHub. Puedes revisarlo, proponer mejoras o alojar noter en tu propio servidor.",
      },
      {
        question: "¿Quién puede ver mis notas?",
        answer: "Solo tú. Un documento lo ven otras personas únicamente si decides compartirlo.",
      },
      {
        question: "¿Puedo escribir con otras personas a la vez?",
        answer: "Sí. Puedes compartir un documento y escribir a la vez con otras personas, gratis como el resto.",
      },
      {
        question: "¿Para qué sirve la lista de espera?",
        answer: "Para avisarte por email en cuanto puedas entrar. No te escribiremos para nada más.",
      },
      {
        question: "¿Tendrá inteligencia artificial?",
        answer: "Sí, vía MCP: podrás conectar tu agente de IA para que edite documentos contigo.",
      },
    ],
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
