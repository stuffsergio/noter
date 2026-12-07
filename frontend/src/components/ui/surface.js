// Estilos compartidos con la landing, para que el editor se vea de la misma familia.

// Superficie flotante (menús, avisos, barras del móvil): la de la navbar de la landing. Blanco translúcido,
// desenfoque y una sombra suave en tres capas en vez de borde.
export const FLOATING =
  "bg-bg/90 backdrop-blur-[12px] shadow-[0_0_0_1px_rgba(5,5,5,0.04),0_1px_2px_rgba(5,5,5,0.08),0_4px_16px_rgba(5,5,5,0.07),0_16px_56px_rgba(5,5,5,0.07)]";

// Elemento blanco "levantado" sobre el fondo gris (pestaña activa, documento abierto en la barra lateral).
export const RAISED = "bg-bg shadow-[0_0_0_1px_rgba(5,5,5,0.04),0_1px_2px_rgba(5,5,5,0.08)]";

// Hoja del documento sobre el fondo gris del editor.
export const SHEET = "bg-bg shadow-[0_0_0_1px_rgba(5,5,5,0.04),0_1px_2px_rgba(5,5,5,0.04),0_12px_40px_-16px_rgba(5,5,5,0.1)]";

// Fondo deslizante de los menús (el elemento señalado), con el mismo muelle que la navbar.
export const SLIDE = { type: "spring", duration: 0.3, bounce: 0.1 };
