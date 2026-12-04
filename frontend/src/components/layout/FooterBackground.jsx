import { GrainGradient } from "@paper-design/shaders-react";

// Fondo del footer: degradado granulado y quieto (speed 0), con focos lavanda y rosa sobre azul noche.
// `frame` fija la composición; cambiarlo mueve los focos de sitio.
export function FooterBackground() {
  return (
    <GrainGradient
      aria-hidden="true"
      className="absolute inset-0 -z-10"
      style={{ width: "100%", height: "100%" }}
      speed={0}
      frame={4200}
      colorBack="#0f1838"
      colors={["#2a438d", "#aab2e2", "#f2a7c6", "#4659b0"]}
      softness={0.75}
      intensity={0.35}
      noise={0.3}
      shape="corners"
    />
  );
}
