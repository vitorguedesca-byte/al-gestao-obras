import type { ReactNode } from 'react'

const BASE = import.meta.env.BASE_URL

/** Campo de texto das telas de entrada (vidro claro sobre a foto). */
export const campoEntrada =
  'w-full h-12 rounded-[12px] border border-black/10 bg-white/85 px-3.5 text-[16px] text-grafite-900 outline-none placeholder:text-grafite-500/70 focus:border-ouro-600 focus:ring-4 focus:ring-ouro-500/20 transition-[border-color,box-shadow] duration-150'

/** Granulação bem leve por cima do fundo. */
function Grao() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-[0.07]">
      <filter id="grao-entrada">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grao-entrada)" />
    </svg>
  )
}

/** Fundo de obra desfocado, a marca da AL e o cartão de vidro: usado no login e no convite. */
export default function MolduraEntrada({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#141210] text-white">
      {/* Canteiro de obra ao fundo, desfocado */}
      <div aria-hidden className="fixed inset-0 overflow-hidden">
        <img src={`${BASE}fundo-obra.jpg`} alt="" className="cena-obra absolute inset-0 size-full object-cover object-[70%_50%] lg:object-center" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,0.7)_0%,rgba(10,9,8,0.15)_38%,rgba(10,9,8,0.1)_52%,rgba(10,9,8,0.6)_100%)] lg:bg-[linear-gradient(90deg,rgba(10,9,8,0.7)_0%,rgba(10,9,8,0.3)_40%,rgba(10,9,8,0.05)_62%,rgba(10,9,8,0.25)_100%)]" />
        <div className="absolute inset-x-0 top-0 h-48 hidden lg:block bg-[linear-gradient(180deg,rgba(10,9,8,0.5),rgba(10,9,8,0))]" />
        <Grao />
      </div>

      <div className="relative z-10 min-h-dvh flex flex-col lg:flex-row">
        {/* Celular e tablet: logo em cima, formulário embaixo */}
        <header className="lg:hidden flex-1 flex flex-col items-center px-6 pt-[calc(env(safe-area-inset-top)+44px)] pb-8">
          <img src={`${BASE}logo-al-branco.png`} alt="AL Empreendimentos" className="h-[72px] w-auto drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)] anima-entrada" />
          <p className="mt-3 text-[15px] font-medium text-white/80 tracking-[-0.01em]">Gestão de Obras</p>
        </header>

        {/* Computador: marca e frase à esquerda */}
        <section className="hidden lg:flex flex-1 flex-col p-14 xl:p-16">
          <img src={`${BASE}logo-al-branco.png`} alt="AL Empreendimentos" className="h-16 w-auto self-start drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]" />
          <div className="mt-auto max-w-[580px] anima-entrada">
            <h1 className="text-[44px] xl:text-[58px] font-semibold leading-[1.04] tracking-[-0.032em] [text-wrap:balance]">Da obra ao pagamento, tudo no controle.</h1>
            <p className="mt-5 max-w-[470px] text-[19px] leading-relaxed text-white/75">Lançamentos das construtoras, equipe, RDO e máquinas da AL em um só lugar.</p>
          </div>
          <p className="mt-12 text-[13px] text-white/50">© {new Date().getFullYear()} AL Empreendimentos</p>
        </section>

        <main className="px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] sm:px-6 sm:pb-10 lg:w-[520px] xl:w-[580px] lg:p-10 xl:p-14 lg:flex lg:items-center">
          <div className="vidro-login anima-entrada w-full max-w-[420px] mx-auto rounded-[28px] p-6 sm:p-8 text-grafite-900 ring-1 ring-white/45 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.65)]">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
