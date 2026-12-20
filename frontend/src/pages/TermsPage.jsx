import { githubUrl } from "@/content/landing";
import { LegalLink, LegalPage, LegalSection } from "@/components/layout/LegalPage";

export default function TermsPage() {
  return (
    <LegalPage
      title="Condiciones de uso"
      lead="noter es gratuito y open source. Estas condiciones son cortas porque el servicio también lo es."
    >
      <LegalSection title="El servicio">
        <p>
          Puedes usar noter sin pagar. El código es público en <LegalLink href={githubUrl}>GitHub</LegalLink> y puedes
          revisarlo o alojarlo tú.
        </p>
      </LegalSection>

      <LegalSection title="Lo que escribes">
        <p>
          Eres responsable de lo que escribes y de con quién lo compartes. No subas contenido ilegal.
        </p>
      </LegalSection>

      <LegalSection title="El servicio puede interrumpirse">
        <p>
          noter todavía no es un producto alojado con un acuerdo de nivel de servicio. Podemos interrumpir el servicio,
          cambiarlo o dejar de ofrecerlo.
        </p>
      </LegalSection>

      <LegalSection title="La cuenta">
        <p>
          Puedes borrar tu cuenta cuando quieras desde Ajustes → Eliminar cuenta. Se eliminan la cuenta y los documentos
          de los que eres dueño.
        </p>
      </LegalSection>

      <LegalSection title="Contacto">
        <p>
          Si tienes una duda sobre estas condiciones, abre una issue en{" "}
          <LegalLink href={`${githubUrl}/issues`}>github.com/stuffsergio/noter</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
