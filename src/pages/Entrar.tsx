import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import type { Usuario } from '../types'
import { useStore } from '../store/store'
import { rotaInicial } from '../components/Layout'
import { iniciais } from '../lib/formato'
import { Botao } from '../components/ui'
import { ATALHOS_DEMO } from '../store/seed'
import { contarLogin } from '../lib/contador'
import { ativo, PERFIS, situacaoConvite } from '../lib/acesso'
import MolduraEntrada, { campoEntrada } from '../components/MolduraEntrada'

export default function Entrar() {
  const usuarios = useStore((s) => s.usuarios)
  const convites = useStore((s) => s.convites)
  const permissoes = useStore((s) => s.permissoes)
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
    navigate(rotaInicial(u, permissoes))
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const procurado = email.trim().toLowerCase()
    if (!procurado) return setErro('Digite seu e-mail.')
    const u = usuarios.find((x) => x.email?.toLowerCase() === procurado && ativo(x)) ?? usuarios.find((x) => x.email?.toLowerCase() === procurado)
    if (u && !ativo(u)) return setErro('Esse acesso foi desativado. Se precisar entrar de novo, fale com o escritório da AL.')
    if (!u && convites.some((c) => c.email === procurado && situacaoConvite(c) === 'pendente'))
      return setErro('Seu acesso ainda não foi criado. Abra o link do convite que a AL enviou e escolha sua senha.')
    if (!u) return setErro('Não encontramos esse e-mail. Para conhecer o sistema, entre por um dos perfis de demonstração.')
    if (!senha) return setErro('Digite sua senha.')
    acessar(u)
  }

  // Os atalhos mostram um exemplo de cada tipo de acesso; os outros (e os criados depois) entram pelo e-mail.
  const demo = ATALHOS_DEMO.map((id) => usuarios.find((u) => u.id === id)).filter((u): u is Usuario => !!u && ativo(u))

  const papel = (u: Usuario) => {
    if (u.perfil === 'construtora' || u.perfil === 'construtora_resp') {
      const nome = (construtoras.find((c) => c.id === u.construtoraId)?.nome ?? 'Construtora').replace(/^Construtora\s+/i, '').replace(/\s+(Engenharia|Ltda\.?)$/i, '')
      return u.perfil === 'construtora' ? nome : `Resp. ${nome}`
    }
    return { admin: 'Administração', financeiro: 'Financeiro', diretoria: 'Diretoria', engenheiro: 'Engenharia', encarregado_al: 'Encarregado' }[u.perfil]
  }

  return (
    <MolduraEntrada>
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
                  className={campoEntrada}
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
                  title={`${u.nome}, ${PERFIS[u.perfil].nome.toLowerCase()}: ${PERFIS[u.perfil].resumo}`}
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
    </MolduraEntrada>
  )
}
