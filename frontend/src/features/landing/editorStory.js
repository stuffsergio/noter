// Motor de la demo del editor del hero. Convierte un avance t (0..1, sale del scroll) en el estado
// completo del editor: qué nota está abierta, qué hay escrito, qué menú se ve, quién más está dentro…
// Es una función pura: el mismo t da siempre el mismo estado, así que al hacer scroll hacia arriba
// la demo se rebobina sola.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
// Avance local de f dentro del tramo [a, b] de un paso.
const seg = (f, a, b) => clamp01((f - a) / (b - a));

const fullLength = (block) => (block.prefix?.length ?? 0) + block.text.length;

function toState(block) {
  return { ...block, typed: fullLength(block), checked: Boolean(block.check) };
}

function findDoc(demo, name) {
  return demo.tree.find((folder) => folder.docs.includes(name))?.name;
}

// Estado de partida: la nota de la intro ya escrita y las demás con su contenido inicial.
export function initialState(demo) {
  const docs = { [demo.activeDoc]: demo.blocks.map(toState) };
  for (const [name, blocks] of Object.entries(demo.docs)) docs[name] = blocks.map(toState);
  return {
    doc: demo.activeDoc,
    open: demo.tree.filter((folder) => folder.open).map((folder) => folder.name),
    docs,
    caret: null, // id del bloque con el cursor propio
    peerCaret: null, // id del bloque con el cursor de la otra persona
    peer: null, // id de la persona que ha entrado
    hover: null, // nota resaltada en la barra lateral antes de abrirla
    menu: null, // { kind: "slash" | "context", block, active }
    typing: false,
    scene: 0,
  };
}

const actions = {
  check(state, step, f) {
    const block = state.docs[step.doc].find((item) => item.id === step.id);
    block.checked = f >= 0.5;
    state.caret = null;
  },

  slash(state, step, f, demo) {
    if (f < 0.1 || f >= 0.92) return;
    // Una línea con "/" y el menú abierto debajo; la selección baja hasta la opción elegida.
    state.docs[step.doc].push({ id: "slash", kind: "p", text: "/", typed: 1 });
    state.caret = "slash";
    const target = demo.slashMenu.indexOf(step.pick);
    state.menu = { kind: "slash", block: "slash", active: Math.min(target, Math.floor(seg(f, 0.25, 0.85) * (target + 1))) };
  },

  type(state, step, f) {
    const doc = state.docs[step.doc];
    let block = doc.find((item) => item.id === step.block.id);
    if (!block) {
      block = { ...step.block, typed: 0, checked: false, by: step.by };
      doc.push(block);
    }
    block.typed = Math.round(f * fullLength(step.block));
    if (step.by) state.peerCaret = block.id;
    else state.caret = block.id;
    state.typing = f > 0 && f < 1;
  },

  open(state, step, f) {
    const folder = findDoc(state.demo, step.doc);
    if (f >= 0.15 && folder && !state.open.includes(folder)) state.open = [...state.open, folder];
    if (f >= 0.3 && f < 0.6) state.hover = step.doc;
    if (f >= 0.6) {
      state.doc = step.doc;
      state.caret = null;
      state.peerCaret = null;
    }
  },

  bold(state, step, f, demo) {
    const block = state.docs[step.doc].find((item) => item.id === step.id);
    state.caret = null;
    if (f >= 0.9) {
      block.bold = step.word;
      return;
    }
    if (f >= 0.1) block.selected = step.word;
    if (f >= 0.35) {
      const usable = demo.contextMenu.flatMap((item, index) => (item ? [index] : []));
      const target = usable.indexOf(demo.contextMenu.findIndex((item) => item?.label === "Negrita"));
      const reached = Math.min(target, Math.floor(seg(f, 0.45, 0.85) * (target + 1)));
      state.menu = { kind: "context", block: block.id, active: usable[reached] };
    }
  },

  join(state, step, f) {
    if (f >= 0.3) state.peer = step.person;
  },

  pause() {},
};

// Estado del editor para un avance t (0..1) de la historia.
export function storyAt(demo, t) {
  const state = initialState(demo);
  state.demo = demo;
  const total = demo.story.reduce((sum, step) => sum + step.w, 0);
  let left = clamp01(t) * total;

  for (const step of demo.story) {
    const f = clamp01(left / step.w);
    // Cada paso empieza desde un estado sin menús ni resaltados pendientes.
    state.menu = null;
    state.hover = null;
    state.typing = false;
    for (const block of state.docs[state.doc] ?? []) block.selected = undefined;
    actions[step.do](state, step, f, demo);
    state.scene = step.scene;
    if (left <= step.w) break;
    left -= step.w;
  }

  delete state.demo;
  return state;
}

// Solo la escena (para la leyenda bajo la ventana), sin construir el estado entero.
export function sceneAt(demo, t) {
  const total = demo.story.reduce((sum, step) => sum + step.w, 0);
  let left = clamp01(t) * total;
  for (const step of demo.story) {
    if (left <= step.w) return step.scene;
    left -= step.w;
  }
  return demo.story.at(-1)?.scene ?? 0;
}
