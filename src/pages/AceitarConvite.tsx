import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { AlertCircle, Ban, Building2, CircleCheck, Eye, EyeOff, HardHat, Hourglass, LinkIcon, type LucideIcon } from 'lucide-react'
import type { Convite } from '../types'
import { useStore, useUsuario } from '../store/store'
import { rotaInicial } from '../components/Layout'
import { ehExterno, ondeAtua, PERFIS, situacaoConvite } from '../lib/acesso'
import { fmtMomento } from '../lib/datas'
import { contarLogin } from '../lib/contador'
import { Botao, IconeTile } from '../components/ui'
import MolduraEntrada, { campoEntrada } from '../components/MolduraEntrada'

/** Tela que abre pelo link do convite: a pessoa confere o acesso, escolhe a senha e já entra. */
export default function AceitarConvite() {
  const { token } = useParams()
  const convite = useStore((s) => s.convites.find((c) => c.token === token))
  const situacao = convite ? situacaoConvite(convite) : null

  return (
    <MolduraEntrada>
      {!convite ? (
        <Estado
          icone={LinkIcon}
          titulo="Convite não encontrado"
          texto="Confira se o link chegou completo. Na demonstração, o convite só abre no mesmo navegador em que foi criado, porque os dados ficam salvos nele."
        />
      ) : situacao === 'aceito' ? (
        <Estado icone={CircleCheck} titulo="Este convite já foi usado" texto="O acesso já foi criado. Entre com o seu e-mail e a senha que você escolheu." />
      ) : situacao === 'vencido' ? (
        <Estado icone={Hourglass} titulo="Este convite venceu" texto="Por segurança, o link vale por poucos dias. Peça um link novo ao escritório da AL." />
      ) : situacao === 'cancelado' ? (
        <Estado icone={Ban} titulo="Este convite foi cancelado" texto="Se você ainda precisa de acesso, fale com o escritório da AL." />
      ) : (
        <Formulario convite={convite} />
      )}
    </MolduraEntrada>
  )
}

function Estado({ icone: Icone, titulo, texto }: { icone: LucideIcon; titulo: string; texto: string }) {
  const navigate = useNavigate()
  return (
    <div className="text-center py-2">
      <span className="mx-auto grid place-items-center size-14 rounded-full bg-black/[0.05]">
        <Icone className="size-7 text-grafite-700" strokeWidth={1.8} />
      </span>
      <h2 className="mt-4 text-[24px] font-bold tracking-[-0.02em] leading-tight">{titulo}</h2>
      <p className="mt-2 text-[15px] leading-snug text-grafite-700">{texto}</p>
      <Botao variante="primario" tamanho="lg" className="w-full h-12 mt-6" onClick={() => navigate('/entrar')}>
        Ir para a tela de entrada
      </Botao>
    </div>
  )
}

function Rotulo({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">
      {children}
    </label>
  )
}

function Formulario({ convite }: { convite: Convite }) {
  const dados = useStore()
  const logado = useUsuario()
  const navigate = useNavigate()
  const [nome, setNome] = useState(convite.nome)
  const [telefone, setTelefone] = useState(convite.telefone ?? '')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')

  const externo = ehExterno(convite.perfil)
  const onde = ondeAtua(convite, dados)
  const primeiro = convite.nome.split(' ')[0]

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (nome.trim().length < 3) return setErro('Digite seu nome completo.')
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    const r = dados.aceitarConvite(convite.token, { nome, telefone })
    if (typeof r === 'string') return setErro(r)
    contarLogin(r.id)
    navigate(rotaInicial(r, useStore.getState().permissoes), { replace: true })
  }

  return (
    <>
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ouro-700">Convite</p>
      <h2 className="mt-1 text-[28px] font-bold tracking-[-0.022em] leading-tight">Olá, {primeiro}</h2>
      <p className="text-[15px] text-grafite-500 mt-1 leading-snug">{convite.criadoPor} liberou o seu acesso ao sistema de obras da AL. Só falta escolher a senha.</p>

      <div className="mt-5 flex gap-3 rounded-[16px] bg-black/[0.045] p-3.5">
        <IconeTile icone={externo ? Building2 : HardHat} cor="grafite" tamanho="lg" />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold leading-tight">{PERFIS[convite.perfil].nome}</div>
          {onde && <div className="text-[13px] text-grafite-700 mt-0.5">{onde}</div>}
          <div className="text-[13px] text-grafite-500 mt-1 leading-snug">{PERFIS[convite.perfil].resumo}</div>
        </div>
      </div>

      <form className="mt-5 space-y-4" onSubmit={enviar} noValidate>
        <div>
          <Rotulo>E-mail de acesso</Rotulo>
          <div className="h-12 flex items-center rounded-[12px] bg-black/[0.035] px-3.5 text-[16px] text-grafite-700 truncate">{convite.email}</div>
        </div>
        <div>
          <Rotulo htmlFor="nome">Nome completo</Rotulo>
          <input id="nome" autoComplete="name" value={nome} onChange={(e) => (setNome(e.target.value), setErro(''))} className={campoEntrada} />
        </div>
        <div>
          <Rotulo htmlFor="tel">Celular (opcional)</Rotulo>
          <input id="tel" type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" value={telefone} onChange={(e) => setTelefone(e.target.value)} className={campoEntrada} />
        </div>
        <div>
          <Rotulo htmlFor="senha">Crie uma senha</Rotulo>
          <div className="relative">
            <input
              id="senha"
              type={verSenha ? 'text' : 'password'}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => (setSenha(e.target.value), setErro(''))}
              className={`${campoEntrada} pr-12`}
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
          <p className="mt-1.5 px-0.5 text-[12px] text-grafite-500">Pelo menos 8 caracteres.</p>
        </div>

        {logado && (
          <p className="rounded-[12px] bg-ouro-50 px-3 py-2.5 text-[13px] leading-snug text-ouro-700">
            Este navegador está conectado como {logado.nome}. Ao criar o acesso, a sessão passa para {primeiro}.
          </p>
        )}

        {erro && (
          <p role="alert" className="flex items-start gap-2 text-[13px] leading-snug text-red-700">
            <AlertCircle className="size-4 shrink-0 mt-px" />
            {erro}
          </p>
        )}

        <Botao type="submit" variante="primario" tamanho="lg" className="w-full h-12">
          Criar acesso e entrar
        </Botao>
      </form>
      <p className="text-[12px] text-grafite-500 text-center mt-4 leading-snug">Link pessoal, de uso único, válido até {fmtMomento(convite.expiraEm)}.</p>
    </>
  )
}
