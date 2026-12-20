import { githubUrl, landing } from "@/content/landing";
import { LegalLink, LegalPage, LegalSection } from "@/components/layout/LegalPage";

const issuesUrl = `${githubUrl}/issues`;

function Maintainer({ name }) {
  const person = landing.footer.credits.people.find((item) => item.name === name);
  if (!person?.url) return name;
  return <LegalLink href={person.url}>{person.name}</LegalLink>;
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Política de privacidad"
      lead="noter guarda lo necesario para que escribas, organices y compartas notas. No vendemos datos y no usamos analítica."
    >
      <LegalSection title="Quién lo mantiene">
        <p>
          El proyecto lo mantienen <Maintainer name="Pablo" /> y <Maintainer name="Sergio" />. No hay una empresa ni un
          encargado de tratamiento aparte de ellos. noter todavía no es un servicio alojado con un acuerdo de nivel de
          servicio: los datos están en la base de la instancia que estés usando.
        </p>
      </LegalSection>

      <LegalSection title="Cuenta">
        <p>
          Si creas una cuenta guardamos tu nombre, tu nombre de usuario, tu email y la contraseña hasheada con argon2id.
          La contraseña en claro no se guarda.
        </p>
      </LegalSection>

      <LegalSection title="Documentos y con quién se comparten">
        <p>
          Guardamos el título y el contenido de tus documentos, las carpetas en las que los ordenas y, si escribes a la
          vez con otra persona, el estado de esa colaboración.
        </p>
        <p>
          Un documento lo ves tú. Si lo compartes, guardamos con qué cuentas lo compartes y si pueden editarlo o solo
          leerlo. También puedes crear un enlace de invitación: en la base de datos solo queda el hash de ese enlace y
          el permiso que da, no el enlace en claro. Quien tenga acceso ve el documento; el resto, no.
        </p>
      </LegalSection>

      <LegalSection title="Sesión">
        <p>
          Al entrar, el navegador guarda la cookie <span className="font-mono text-[0.9em]">noter_session</span>. Es
          HttpOnly y SameSite Lax, y en producción además Secure. En la base de datos solo se guarda el hash SHA-256 de
          ese identificador, junto con su caducidad, no el valor de la cookie.
        </p>
      </LegalSection>

      <LegalSection title="Lista de espera">
        <p>
          Si dejas tu email en la página de inicio, guardamos ese email y la fecha. Sirve para avisarte cuando puedas
          entrar. No lo usamos para nada más.
        </p>
      </LegalSection>

      <LegalSection title="Pedir el borrado">
        <p>
          Con la sesión iniciada, entra en Ajustes y elige Eliminar cuenta. Se borran tu cuenta, tus sesiones, tus
          carpetas y los documentos de los que eres dueño. Si solo tenías acceso a un documento de otra persona, dejas
          de tenerlo; ese documento sigue existiendo para su dueño.
        </p>
        <p>
          Si no tienes sesión, pide el borrado en las <LegalLink href={issuesUrl}>issues del repositorio</LegalLink>.
          Ahí también puedes pedir que quitemos un email de la lista de espera.
        </p>
      </LegalSection>

      <LegalSection title="Contacto">
        <p>
          Para cualquier duda sobre privacidad, abre una issue en{" "}
          <LegalLink href={issuesUrl}>github.com/stuffsergio/noter</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
