import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import type { Perfil, Usuario } from '../types'
import { useStore } from '../store/store'
import { rotaInicial } from '../components/Layout'
import { iniciais } from '../lib/formato'
import { Botao } from '../components/ui'
import { EMAILS_DEMO } from '../store/seed'
import { contarLogin } from '../lib/contador'

const SOBRE: Record<Perfil, string> = {
  admin: 'Resumo, aprovação dos lançamentos, pagamentos, apuração da equipe, RDO e máquinas.',
  encarregado_al: 'Chamada da equipe, RDO e máquinas pelo celular, nas obras que a AL executa.',
  construtora: 'Lança os gastos da semana, fecha no corte e acompanha aprovação e pagamento.',
}

const BASE = import.meta.env.BASE_URL

const campo =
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

export default function Entrar() {
  const usuarios = useStore((s) => s.usuarios)
  const construtoras = useStore((s) => s.construtoras)
  const entrar = useStore((s) => s.entrar)
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [esqueci, setEsqueci] = useState(false)

  const acessar = (u: Usuario) => {
    entrar(u.id)
    contarLogin(u.id)
    navigate(rotaInicial(u.perfil))
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const procurado = email.trim().toLowerCase()
    if (!procurado) return setErro('Digite seu e-mail.')
    const u = usuarios.find((x) => x.email?.toLowerCase() === procurado)
    if (!u) return setErro('Não encontramos esse e-mail. Para conhecer o sistema, entre por um dos perfis de demonstração.')
    if (!senha) return setErro('Digite sua senha.')
    acessar(u)
  }

  // Os cartões de acesso rápido mostram só os quatro perfis de exemplo; acessos criados depois entram pelo e-mail.
  const demo = usuarios.filter((u) => u.id in EMAILS_DEMO)

  const papel = (u: Usuario) => {
    if (u.perfil === 'admin') return 'Administração'
    if (u.perfil === 'encarregado_al') return 'Encarregado'
    const nome = construtoras.find((c) => c.id === u.construtoraId)?.nome ?? 'Construtora'
    return nome.replace(/^Construtora\s+/i, '').replace(/\s+(Engenharia|Ltda\.?)$/i, '')
  }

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
            <h2 className="text-[28px] font-bold tracking-[-0.022em] leading-tight">Entrar</h2>
            <p className="text-[15px] text-grafite-500 mt-1">Use o e-mail cadastrado na AL.</p>

            <form className="mt-6 space-y-4" onSubmit={enviar} noValidate>
              <label className="block">
                <span className="block text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">E-mail</span>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="nome@empresa.com.br"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setErro('')
                  }}
                  className={campo}
                />
              </label>

              <div>
                <div className="flex items-baseline justify-between mb-1.5 px-0.5">
                  <label htmlFor="senha" className="text-[13px] font-medium text-grafite-700">
                    Senha
                  </label>
                  <button type="button" onClick={() => setEsqueci((v) => !v)} className="text-[13px] font-medium text-ouro-700 hover:underline underline-offset-2">
                    Esqueceu a senha?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="senha"
                    type={verSenha ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={senha}
                    onChange={(e) => {
                      setSenha(e.target.value)
                      setErro('')
                    }}
                    className={`${campo} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setVerSenha((v) => !v)}
                    aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 grid place-items-center size-9 rounded-full text-grafite-500 hover:bg-black/5 active:scale-[0.94] transition-transform"
                  >
                    {verSenha ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                  </button>
                </div>
                {esqueci && <p className="mt-2 px-0.5 text-[13px] leading-snug text-grafite-700">Peça ao escritório da AL para criar uma senha nova. O link chega no seu e-mail.</p>}
              </div>

              {erro && (
                <p role="alert" className="flex items-start gap-2 text-[13px] leading-snug text-red-700">
                  <AlertCircle className="size-4 shrink-0 mt-px" />
                  {erro}
                </p>
              )}

              <Botao type="submit" variante="primario" tamanho="lg" className="w-full h-12">
                Entrar
              </Botao>
            </form>

            <div className="flex items-center gap-3 mt-7 mb-3 text-[12px] font-medium uppercase tracking-[0.05em] text-grafite-500">
              <span className="h-px flex-1 bg-black/10" />
              Demonstração
              <span className="h-px flex-1 bg-black/10" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {demo.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => acessar(u)}
                  title={`${u.nome}: ${SOBRE[u.perfil]}`}
                  className="flex items-center gap-2.5 rounded-[14px] bg-black/[0.045] hover:bg-black/[0.075] p-2 pr-2.5 text-left transition-[background-color,transform] duration-100 active:scale-[0.97]"
                >
                  <span className="grid place-items-center size-9 rounded-full bg-grafite-900 text-ouro-400 text-[13px] font-semibold shrink-0">{iniciais(u.nome)}</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold leading-tight truncate">{u.nome.split(' ')[0]}</span>
                    <span className="block text-[12px] text-grafite-500 leading-tight truncate mt-0.5">{papel(u)}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[12px] text-grafite-500 text-center mt-4">Dados fictícios, salvos só neste navegador.</p>
          </div>
        </main>
      </div>
    </div>
  )
}
