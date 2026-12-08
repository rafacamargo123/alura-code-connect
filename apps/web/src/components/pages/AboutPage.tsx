import { LogoMark } from '../atoms/LogoMark.tsx'
import { Text } from '../atoms/Text.tsx'

const bodyText = 'text-lg md:text-2xl'
const sectionTitle = 'text-2xl font-semibold text-light-gray md:text-3xl'

/** "Sobre nós": apresentação da comunidade (rota pública dentro do `AppTemplate`). */
export function AboutPage() {
  return (
    <div className="flex flex-col gap-10 pb-20 md:gap-14">
      <img
        src="/about-banner-1024.webp"
        srcSet="/about-banner-640.webp 640w, /about-banner-1024.webp 1024w"
        sizes="(min-width: 768px) 995px, 100vw"
        alt="Cérebro digital em neon verde sobre uma plataforma, em um ambiente de data center"
        className="h-48 w-full object-cover object-[center_40%] md:h-99"
      />

      <header className="flex flex-col items-center gap-4 text-center font-medium">
        <h1 className="text-3xl text-primary md:text-5xl">Bem-Vindo ao CodeConnect!</h1>
        <p className="text-2xl text-light-gray md:text-4xl">Onde a comunidade e o código se unem!</p>
      </header>

      <Text className={bodyText}>
        No coração da revolução digital está a colaboração. CodeConnect nasceu da visão de criar um espaço onde
        desenvolvedores, programadores e entusiastas da tecnologia podem se conectar, aprender e colaborar de maneira
        inigualável. Somos uma comunidade global apaixonada por código e estamos comprometidos em oferecer um ambiente
        inclusivo e inspirador para todos os níveis de habilidade.
      </Text>

      <section className="flex flex-col gap-6 md:flex-row md:gap-14">
        <div className="flex flex-1 flex-col gap-6">
          <h2 className={sectionTitle}>Nossa Missão</h2>
          <Text className={bodyText}>
            Na CodeConnect, acreditamos que a colaboração é a essência da inovação. Nossa missão é fornecer uma
            plataforma onde os mentes criativas podem se unir, compartilhar conhecimento, e desenvolver projetos
            extraordinários. Quer você seja um novato ansioso para aprender ou um veterano experiente, você encontrará
            aqui um lar para suas aspirações tecnológicas.
          </Text>
        </div>
        {/* Recorte ampliado, como no Figma (geometria específica do design). */}
        <div className="relative h-92 flex-1 overflow-hidden">
          <img
            src="/about-mission-1024.webp"
            srcSet="/about-mission-640.webp 640w, /about-mission-1024.webp 1024w"
            sizes="(min-width: 768px) 470px, 100vw"
            alt="Pessoa de óculos programando à noite diante de dois monitores com circuitos em verde"
            className="absolute top-[-36.45%] left-[-22.52%] block h-auto w-[145.05%] max-w-none"
          />
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className={sectionTitle}>Junte-se a Nós!</h2>
        <Text className={bodyText}>
          Estamos animados para ter você conosco nesta jornada empolgante. Junte-se à nossa comunidade vibrante e
          descubra o poder da colaboração no mundo do código.
        </Text>
      </section>

      <div className="flex items-center gap-8">
        <LogoMark />
        <p className="text-2xl text-mid-gray md:text-3xl">
          Juntos, vamos transformar ideias em inovações e moldar o futuro digital.
        </p>
      </div>
    </div>
  )
}
