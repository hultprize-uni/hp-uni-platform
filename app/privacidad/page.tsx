import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getContactInfo } from "@/lib/queries/public";
import { BackLink } from "@/components/ui/back-link";

// Política de privacidad. Google la exige para publicar el acceso con Google. Describe los datos que la aplicación
// recoge; se debe actualizar cuando cambien el formulario de inscripción, las cookies o los proveedores.

export const metadata: Metadata = {
  title: "Política de privacidad | Hult Prize at UNI",
  description: "Qué datos personales recoge la web de Hult Prize at UNI, para qué se usan y cómo ejercer tus derechos.",
};

const UPDATED = "29 de diciembre de 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold leading-snug text-white">{title}</h2>
      <div className="mt-3 space-y-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
    </section>
  );
}

export default async function PrivacyPage() {
  await connection();
  const { email } = await getContactInfo();
  return (
    <div className="min-h-dvh bg-brand-ink text-white">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt="Hult Prize at UNI 2027"
            width={381}
            height={258}
            priority
            className="h-16 w-auto object-contain"
          />
        </Link>
        <BackLink>Volver al sitio</BackLink>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 pb-20 pt-6 text-base leading-7 text-white/75 sm:px-8">
        <h1 className="text-balance text-3xl font-bold leading-tight text-white sm:text-4xl">Política de privacidad</h1>
        <p className="mt-3 text-sm text-white/55">Última actualización: {UPDATED}</p>
        <p className="mt-6">
          Esta política explica qué datos personales recoge la web de Hult Prize at UNI, el concurso de emprendimiento
          que organiza el equipo de Hult Prize en la Universidad Nacional de Ingeniería, y para qué los usa.
        </p>

        <Section title="Qué datos recogemos">
          <ul>
            <li>
              <strong className="text-white">Inscripción:</strong> nombre del equipo, descripción del proyecto y, por cada
              integrante, nombre completo, correo, número de celular y código UNI si lo tiene.
            </li>
            <li>
              <strong className="text-white">Búsqueda de equipo:</strong> si te inscribes de forma individual y pides
              ayuda para formar equipo, qué se te da mejor, los temas que te interesan y cuándo puedes reunirte. Cuando
              te proponemos un equipo, las demás personas de la propuesta ven tu nombre de pila y esas respuestas. Tu
              correo y celular se comparten con ellas solo si el equipo llega a formarse. Lo mismo ocurre si te
              proponemos sumar a alguien a tu equipo o si una persona inscrita te invita escribiendo tu correo.
            </li>
            <li>
              <strong className="text-white">Participación:</strong> los archivos y enlaces que tu equipo entrega, y sus
              calificaciones.
            </li>
            <li>
              <strong className="text-white">Acceso con Google:</strong> disponible solo para la directiva. Recibimos tu
              nombre, correo y foto de perfil, y los usamos únicamente para identificar tu cuenta y comprobar que tienes
              permiso de acceso. Nunca vemos tu contraseña de Google.
            </li>
            <li>
              <strong className="text-white">Visitas:</strong> contamos las visitas a las páginas públicas con un
              identificador aleatorio guardado en una cookie. No guardamos tu dirección IP junto a ese conteo.
            </li>
            <li>
              <strong className="text-white">Bot de WhatsApp:</strong> si le escribes a nuestro asistente virtual,
              guardamos tus consultas y sus respuestas por 30 días para dar seguimiento a la conversación y mejorar la
              información. En lugar de tu número, guardamos un código derivado de él. Las respuestas las genera una
              inteligencia artificial de Google (Gemini). Google puede usar esos mensajes y respuestas para mejorar sus
              productos, y personas autorizadas por Google pueden revisarlos. No le envíes datos personales.
            </li>
          </ul>
        </Section>

        <Section title="Para qué los usamos">
          <ul>
            <li>Gestionar las inscripciones y confirmar la participación de cada equipo.</li>
            <li>Ayudarte a formar equipo si te inscribes por tu cuenta y lo pides.</li>
            <li>Enviarte tus credenciales de acceso y comunicaciones sobre el concurso.</li>
            <li>Recibir y evaluar las entregas, y definir a los equipos finalistas.</li>
            <li>Conocer cuántas personas visitan la web.</li>
            <li>Responder las consultas que envías al bot de WhatsApp.</li>
          </ul>
          <p>No vendemos tus datos ni los usamos para publicidad.</p>
        </Section>

        <Section title="Quién puede verlos">
          <p>
            El equipo organizador y el jurado, en la medida en que lo necesiten para realizar el concurso, y tus
            compañeros de equipo según lo descrito en «Búsqueda de equipo». Para que la web
            funcione usamos servicios de terceros que procesan datos por encargo nuestro: Supabase (base de datos, cuentas y
            archivos), Vercel (alojamiento de la web), Resend (envío de correos), Google (inicio de sesión y correo de
            contacto) y Meta (mensajes de WhatsApp). En el bot de WhatsApp, Google también genera las respuestas y trata
            los mensajes según sus propias condiciones, como se explica en «Bot de WhatsApp». Sus servidores pueden estar fuera del Perú.
          </p>
        </Section>

        <Section title="Cookies">
          <p>
            Usamos cookies propias para mantener tu sesión iniciada y para contar visitas. No usamos cookies publicitarias.
            Puedes borrarlas o bloquearlas desde tu navegador; si lo haces, no podrás iniciar sesión.
          </p>
        </Section>

        <Section title="Cuánto tiempo los conservamos">
          <p>Conservamos los datos mientras sean necesarios para organizar el concurso, salvo las consultas al bot de WhatsApp, que eliminamos de nuestra base de datos a los 30 días. Puedes pedir antes su eliminación. Google puede conservar por más tiempo los mensajes que usa para mejorar sus productos.</p>
        </Section>

        <Section title="Tus derechos">
          <p>
            Según la Ley N.° 29733, Ley de Protección de Datos Personales del Perú, puedes pedir acceder a tus datos,
            corregirlos, eliminarlos u oponerte a su uso.
          </p>
          <p>
            Para hacerlo,{" "}
            {email ? (
              <>
                escríbenos a{" "}
                <a href={`mailto:${email}`} className="break-all text-brand-pink-3 underline underline-offset-4 hover:text-white">
                  {email}
                </a>
                .
              </>
            ) : (
              <>
                contacta al equipo organizador desde la sección{" "}
                <Link href="/#equipo" className="text-brand-pink-3 underline underline-offset-4 hover:text-white">
                  Nuestro equipo
                </Link>
                .
              </>
            )}
          </p>
        </Section>

        <Section title="Cambios en esta política">
          <p>Si cambiamos la forma en que tratamos tus datos, publicaremos la nueva versión en esta página.</p>
        </Section>
      </main>
    </div>
  );
}
