import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AlertCircle, ArrowLeft, Building2, HardHat, Lock, Plus, Trash2, UserPlus, X } from 'lucide-react'
import type { Construtora, Contrato, Convite, Obra, Unidade, Usuario } from '../types'
import { useStore, type NovoConvite } from '../store/store'
import { emailValido, SUGESTOES_FRENTE, SUGESTOES_TIPO_OBRA, UNIDADES } from '../lib/obras'
import { alcance, ativo, situacaoConvite } from '../lib/acesso'
import { cargoPadrao, EnviarConvite, useEmailsEmUso } from '../components/Convites'
import { fmtData, hoje } from '../lib/datas'
import { dinheiro, iniciais, uid } from '../lib/formato'
import { Aviso, Botao, Campo, Cartao, cx, Entrada, Modal, Selecao, Vazio } from '../components/ui'

interface LinhaServico {
  id: string
  frente: string
  nome: string
  unidade: Unidade
  previsto: string
  executadoAntes: string
}

const NOVA_CONSTRUTORA = '__nova'
const num = (s: string) => {
  const n = Number(String(s).replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export default function ObraEditar() {
  const { id } = useParams()
  const existente = useStore((s) => (id ? s.obras.find((o) => o.id === id) : undefined))
  if (id && !existente) return <Vazio icone={HardHat} titulo="Obra não encontrada" acao={<Link to="/obras" className="text-ouro-700 font-medium">Voltar para Obras</Link>} />
  return <Formulario key={id ?? 'nova'} existente={existente} />
}

// ---------- Peças do formulário ----------

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="px-1 text-[19px] font-semibold tracking-[-0.016em] leading-tight">{titulo}</h2>
      {descricao && <p className="px-1 mt-1 text-[14px] text-grafite-500 leading-snug">{descricao}</p>}
      <Cartao className="mt-3 p-4 sm:p-5">{children}</Cartao>
    </section>
  )
}

function Opcao({ ativa, titulo, texto, onClick }: { ativa: boolean; titulo: string; texto: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativa}
      className={cx(
        'rounded-[14px] border px-3.5 py-3 text-left transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.98]',
        ativa ? 'border-grafite-900 ring-1 ring-grafite-900' : 'border-grafite-300 hover:border-grafite-500',
      )}
    >
      <div className="font-semibold text-[15px]">{titulo}</div>
      <div className="text-[13px] text-grafite-500 leading-snug mt-0.5">{texto}</div>
    </button>
  )
}

interface Pessoa {
  nome: string
  email: string
}

function Desfazer({ nome, onClick }: { nome: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Desfazer convite de ${nome}`} className="grid place-items-center size-8 rounded-full text-grafite-500 hover:bg-preenchimento">
      <X className="size-4" />
    </button>
  )
}

function Pessoa({ u, detalhe, acao }: { u: Pick<Usuario, 'nome' | 'email'>; detalhe?: string; acao?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <span className="grid place-items-center size-9 rounded-full bg-grafite-900 text-ouro-400 text-[13px] font-semibold shrink-0">{iniciais(u.nome)}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-tight truncate">{u.nome}</span>
        <span className="block text-[13px] text-grafite-500 leading-tight truncate mt-0.5">{[u.email, detalhe].filter(Boolean).join(' · ')}</span>
      </span>
      {acao}
    </div>
  )
}

/** Formulário curto para dar acesso a alguém (nome e e-mail). */
function FormAcesso({ emailsEmUso, onAdicionar, onCancelar, rotuloBotao }: { emailsEmUso: Set<string>; onAdicionar: (nome: string, email: string) => void; onCancelar: () => void; rotuloBotao: string }) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    if (nome.trim().length < 3) return setErro('Digite o nome completo.')
    if (!emailValido(em)) return setErro('Esse e-mail não parece certo.')
    if (emailsEmUso.has(em)) return setErro('Esse e-mail já tem acesso ao sistema.')
    onAdicionar(nome.trim(), em)
  }
  return (
    <form onSubmit={enviar} className="mt-3 rounded-[14px] bg-fundo p-3 space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <Campo rotulo="Nome">
          <Entrada value={nome} onChange={(e) => (setNome(e.target.value), setErro(''))} autoFocus />
        </Campo>
        <Campo rotulo="E-mail de acesso">
          <Entrada type="email" inputMode="email" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => (setEmail(e.target.value), setErro(''))} placeholder="nome@empresa.com.br" />
        </Campo>
      </div>
      {erro && (
        <p role="alert" className="flex items-center gap-1.5 text-[13px] text-red-700">
          <AlertCircle className="size-4 shrink-0" /> {erro}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Botao type="button" tamanho="sm" variante="fantasma" onClick={onCancelar}>
          Cancelar
        </Botao>
        <Botao type="submit" tamanho="sm" variante="escuro">
          {rotuloBotao}
        </Botao>
      </div>
    </form>
  )
}

// ---------- Formulário ----------

function Formulario({ existente }: { existente?: Obra }) {
  const dados = useStore()
  const navigate = useNavigate()
  const novo = !existente

  const [obra, setObra] = useState<Obra>(() => existente ?? { id: uid(), nome: '', tipoObra: '', local: '', modalidade: 'propria', inicio: hoje(), frentes: [] })
  const propria = obra.modalidade === 'propria'
  const muda = <K extends keyof Obra>(k: K, v: Obra[K]) => setObra((o) => ({ ...o, [k]: v }))

  // Frentes e serviços (obra própria)
  const [linhas, setLinhas] = useState<LinhaServico[]>(() =>
    dados.servicos.filter((s) => s.obraId === existente?.id).map((s) => ({ ...s, previsto: String(s.previsto), executadoAntes: String(s.executadoAntes) })),
  )
  const [novaFrente, setNovaFrente] = useState('')
  const mudaLinha = (id: string, patch: Partial<LinhaServico>) => setLinhas((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const comProducao = (servicoId: string) => dados.rdos.some((r) => (r.producao[servicoId] ?? 0) > 0)
  const adicionarFrente = (e?: FormEvent) => {
    e?.preventDefault()
    const f = novaFrente.trim()
    if (!f || obra.frentes.some((x) => x.toLowerCase() === f.toLowerCase())) return setNovaFrente('')
    muda('frentes', [...obra.frentes, f])
    setNovaFrente('')
  }
  const nomesServico = [...new Set(dados.servicos.map((s) => s.nome))]

  // Encarregados da AL (obra própria): quem já tem acesso é marcado ou desmarcado; gente nova recebe convite.
  const encarregadosAL = dados.usuarios.filter((u) => u.perfil === 'encarregado_al' && ativo(u))
  const [encarregadoIds, setEncarregadoIds] = useState<string[]>(() => (existente ? encarregadosAL.filter((u) => u.obraIds?.includes(existente.id)).map((u) => u.id) : []))
  const [convitesAL, setConvitesAL] = useState<Pessoa[]>([])
  const [addAL, setAddAL] = useState(false)
  const pendentes = dados.convites.filter((c) => situacaoConvite(c) === 'pendente')
  const pendentesAL = pendentes.filter((c) => c.perfil === 'encarregado_al' && c.obraIds?.includes(obra.id))

  // Construtora e contrato (obra contratada)
  const contratoAtual = existente ? dados.contratos.find((c) => c.obraId === existente.id) : undefined
  const [contrato, setContrato] = useState<Contrato>(
    () => contratoAtual ?? { id: uid(), construtoraId: dados.construtoras[0]?.id ?? '', obraId: obra.id, descricao: '', modalidade: 'empreitada', valor: 0, retencaoPct: 5 },
  )
  const [construtoraNova, setConstrutoraNova] = useState<Construtora | null>(() => (!contratoAtual && !dados.construtoras.length ? { id: uid(), nome: '', cnpj: '', pix: '' } : null))
  const [valorTxt, setValorTxt] = useState(contratoAtual ? String(contratoAtual.valor) : '')
  const [retencaoTxt, setRetencaoTxt] = useState(String(contratoAtual?.retencaoPct ?? 5))
  // Pessoas da construtora: o responsável vê todas as obras dela; cada encarregado, só as liberadas.
  const daConstrutora = (u: Usuario) => ativo(u) && !construtoraNova && u.construtoraId === contrato.construtoraId
  const responsaveis = dados.usuarios.filter((u) => u.perfil === 'construtora_resp' && daConstrutora(u))
  const encarregadosConstrutora = dados.usuarios.filter((u) => u.perfil === 'construtora' && daConstrutora(u))
  const [encConstrutoraIds, setEncConstrutoraIds] = useState<string[]>(() =>
    contratoAtual ? dados.usuarios.filter((u) => u.perfil === 'construtora' && u.contratoIds?.includes(contratoAtual.id)).map((u) => u.id) : [],
  )
  const pendentesConstrutora = construtoraNova
    ? []
    : pendentes.filter((c) => c.construtoraId === contrato.construtoraId && (c.perfil === 'construtora_resp' || (contratoAtual && c.contratoIds?.includes(contratoAtual.id))))
  const [convitesConstrutora, setConvitesConstrutora] = useState<Pessoa[]>([])
  const [addConstrutora, setAddConstrutora] = useState(false)
  const empreitada = contrato.modalidade === 'empreitada'

  const emUso = useEmailsEmUso()
  const emailsEmUso = new Set([...emUso, ...convitesAL.map((p) => p.email), ...convitesConstrutora.map((p) => p.email)])
  const [enviar, setEnviar] = useState<Convite[] | null>(null)

  const [tentou, setTentou] = useState(false)
  const [encerrar, setEncerrar] = useState(false)

  // ---------- Conferência ----------
  const erros: string[] = []
  if (obra.nome.trim().length < 3) erros.push('Dê um nome à obra, com pelo menos 3 letras.')
  else if (dados.obras.some((o) => o.id !== obra.id && o.nome.trim().toLowerCase() === obra.nome.trim().toLowerCase())) erros.push('Já existe uma obra com esse nome.')
  if (!obra.inicio) erros.push('Informe a data de início.')
  if (propria) {
    if (linhas.some((l) => !l.nome.trim() || !l.frente || num(l.previsto) <= 0)) erros.push('Complete ou remova os serviços sem nome, frente ou quantidade prevista.')
    if (linhas.some((l) => num(l.executadoAntes) > num(l.previsto))) erros.push('O "já executado" de um serviço passou do previsto.')
  } else {
    if (construtoraNova ? construtoraNova.nome.trim().length < 2 : !contrato.construtoraId) erros.push(construtoraNova ? 'Informe o nome da nova construtora.' : 'Escolha a construtora.')
    if (num(valorTxt) <= 0) erros.push(empreitada ? 'Informe o valor do contrato.' : 'Informe o orçamento estimado.')
    if (num(retencaoTxt) < 0 || num(retencaoTxt) > 30) erros.push('A retenção deve ficar entre 0% e 30%.')
  }

  const salvar = () => {
    if (erros.length) return setTentou(true)
    const o: Obra = { ...obra, nome: obra.nome.trim(), tipoObra: obra.tipoObra.trim() || (propria ? 'Obra própria' : 'Obra contratada'), local: obra.local.trim() }
    const novosConvites: NovoConvite[] = []
    let construtora: Construtora | undefined
    let k: Contrato | undefined
    if (propria)
      novosConvites.push(...convitesAL.map((p) => ({ ...p, perfil: 'encarregado_al' as const, cargo: cargoPadrao('encarregado_al'), obraIds: [o.id], dias: 7 })))
    else {
      construtora = construtoraNova ? { ...construtoraNova, nome: construtoraNova.nome.trim(), cnpj: construtoraNova.cnpj.trim(), pix: construtoraNova.pix.trim() } : undefined
      const construtoraId = construtora?.id ?? contrato.construtoraId
      const nomeConstrutora = construtora?.nome ?? dados.construtoras.find((c) => c.id === construtoraId)?.nome ?? ''
      k = {
        ...contrato,
        obraId: o.id,
        construtoraId,
        descricao: contrato.descricao.trim() || (empreitada ? 'Pagamento por serviço medido' : 'A AL reembolsa os gastos da semana'),
        valor: num(valorTxt),
        retencaoPct: num(retencaoTxt),
      }
      const contratoId = k.id
      novosConvites.push(...convitesConstrutora.map((p) => ({ ...p, perfil: 'construtora' as const, cargo: cargoPadrao('construtora', nomeConstrutora), construtoraId, contratoIds: [contratoId], dias: 7 })))
    }
    dados.salvarObra({
      obra: o,
      servicos: propria
        ? linhas.map((l) => ({ id: l.id, obraId: o.id, frente: l.frente, nome: l.nome.trim(), unidade: l.unidade, previsto: num(l.previsto), executadoAntes: num(l.executadoAntes) }))
        : [],
      encarregadoIds: propria ? encarregadoIds : [],
      encarregadoConstrutoraIds: propria ? [] : encConstrutoraIds,
      construtora,
      contrato: k,
      novosConvites,
    })
    // Quem foi convidado só entra depois de abrir o link: mostra os links para enviar antes de sair da tela.
    if (!novosConvites.length) return navigate('/obras')
    const emails = new Set(novosConvites.map((c) => c.email))
    setEnviar(useStore.getState().convites.filter((c) => emails.has(c.email) && situacaoConvite(c) === 'pendente'))
  }

  return (
    <div className="max-w-4xl">
      <Link to="/obras" className="inline-flex items-center gap-1 text-sm text-grafite-500 hover:text-grafite-900 mb-3">
        <ArrowLeft className="size-4" /> Obras
      </Link>
      <h1 className="text-[30px] sm:text-[34px] font-bold tracking-[-0.024em] leading-tight">{novo ? 'Nova obra' : 'Editar obra'}</h1>
      <p className="text-[15px] text-grafite-500 mt-1 mb-7">{novo ? 'Cadastre a obra, quem executa e o que está previsto.' : obra.nome}</p>

      <div className="space-y-8">
        {novo ? (
          <Secao titulo="Quem executa a obra?">
            <div className="grid sm:grid-cols-2 gap-2.5">
              <Opcao ativa={propria} titulo="A AL executa" texto="Equipe e máquinas da AL. Tem chamada diária e RDO." onClick={() => muda('modalidade', 'propria')} />
              <Opcao ativa={!propria} titulo="Construtora contratada" texto="A construtora lança os gastos da semana; a AL aprova e paga." onClick={() => muda('modalidade', 'contratada')} />
            </div>
          </Secao>
        ) : (
          <Aviso tom="azul" icone={Lock}>
            {propria ? 'Obra executada pela AL.' : 'Obra executada por construtora contratada.'} Isso não muda depois de a obra ser criada.
          </Aviso>
        )}

        <Secao titulo="Dados da obra">
          <div className="space-y-4">
            <Campo rotulo="Nome da obra">
              <Entrada value={obra.nome} onChange={(e) => muda('nome', e.target.value)} placeholder="Ex.: Loteamento Recanto Verde" />
            </Campo>
            <div className="grid sm:grid-cols-2 gap-4">
              <Campo rotulo="Tipo de obra">
                <Entrada value={obra.tipoObra} onChange={(e) => muda('tipoObra', e.target.value)} placeholder="Ex.: Terraplanagem" list="tipos-obra" />
                <datalist id="tipos-obra">
                  {[...new Set([...SUGESTOES_TIPO_OBRA, ...dados.obras.map((o) => o.tipoObra)])].map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </Campo>
              <Campo rotulo="Local">
                <Entrada value={obra.local} onChange={(e) => muda('local', e.target.value)} placeholder="Bairro, cidade" />
              </Campo>
            </div>
            <Campo rotulo="Início" className="sm:max-w-[calc(50%-8px)]">
              <Entrada type="date" value={obra.inicio} onChange={(e) => muda('inicio', e.target.value)} />
            </Campo>
          </div>
        </Secao>

        {propria ? (
          <>
            <Secao titulo="Frentes de serviço" descricao="Como o trabalho é dividido no canteiro. Cada frente agrupa serviços no RDO e no avanço da obra.">
              <div className="flex flex-wrap items-center gap-2">
                {obra.frentes.map((f) => {
                  const usada = linhas.some((l) => l.frente === f)
                  return (
                    <span key={f} className="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-grafite-900 text-white text-[13px] font-medium">
                      {f}
                      <button
                        type="button"
                        disabled={usada}
                        onClick={() => muda('frentes', obra.frentes.filter((x) => x !== f))}
                        title={usada ? 'Tem serviços nesta frente' : 'Remover frente'}
                        aria-label={`Remover frente ${f}`}
                        className="grid place-items-center size-6 rounded-full hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  )
                })}
                <form onSubmit={adicionarFrente} className="inline-flex items-center gap-1.5">
                  <input
                    value={novaFrente}
                    onChange={(e) => setNovaFrente(e.target.value)}
                    list="sugestoes-frente"
                    placeholder={obra.frentes.length ? 'Outra frente' : 'Ex.: Terraplanagem'}
                    aria-label="Nova frente"
                    className="h-8 w-40 rounded-full border border-grafite-300 bg-white px-3 text-[14px] outline-none focus:border-ouro-600 focus:ring-4 focus:ring-ouro-500/20"
                  />
                  <datalist id="sugestoes-frente">
                    {SUGESTOES_FRENTE.filter((f) => !obra.frentes.includes(f)).map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                  <Botao type="submit" tamanho="sm" icone={Plus} disabled={!novaFrente.trim()}>
                    Adicionar
                  </Botao>
                </form>
              </div>
            </Secao>

            <Secao titulo="Serviços previstos" descricao="O que vai ser medido no RDO. Se a obra já começou antes do sistema, informe quanto já foi feito.">
              {linhas.length > 0 && (
                <div className="hidden xl:grid xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1.2fr)_112px_minmax(0,0.85fr)_minmax(0,0.85fr)_36px] gap-2 px-0.5 pb-1.5 text-[12px] font-medium text-grafite-500">
                  <span>Serviço</span>
                  <span>Frente</span>
                  <span>Unidade</span>
                  <span>Previsto</span>
                  <span>Já executado</span>
                  <span />
                </div>
              )}
              <div className="space-y-2">
                {linhas.map((l) => {
                  const travado = comProducao(l.id)
                  return (
                    <div key={l.id} className="grid grid-cols-2 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.75fr)_minmax(0,0.95fr)_minmax(0,0.95fr)_40px] xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1.2fr)_112px_minmax(0,0.85fr)_minmax(0,0.85fr)_36px] gap-2 items-end rounded-[14px] bg-fundo xl:bg-transparent p-3 xl:p-0">
                      <label className="col-span-2 md:col-span-4 xl:col-span-1">
                        <span className="xl:hidden block text-[12px] text-grafite-500 mb-1">Serviço</span>
                        <Entrada value={l.nome} onChange={(e) => mudaLinha(l.id, { nome: e.target.value })} placeholder="Ex.: Aterro compactado" list="nomes-servico" aria-label="Serviço" />
                      </label>
                      <label>
                        <span className="xl:hidden block text-[12px] text-grafite-500 mb-1">Frente</span>
                        <Selecao value={l.frente} onChange={(e) => mudaLinha(l.id, { frente: e.target.value })} aria-label="Frente">
                          {!l.frente && <option value="">Escolha</option>}
                          {obra.frentes.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </Selecao>
                      </label>
                      <label>
                        <span className="xl:hidden block text-[12px] text-grafite-500 mb-1">Unidade</span>
                        <Selecao value={l.unidade} onChange={(e) => mudaLinha(l.id, { unidade: e.target.value as Unidade })} aria-label="Unidade">
                          {UNIDADES.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </Selecao>
                      </label>
                      <label>
                        <span className="xl:hidden block text-[12px] text-grafite-500 mb-1">Previsto</span>
                        <Entrada type="number" min={0} inputMode="decimal" value={l.previsto} onChange={(e) => mudaLinha(l.id, { previsto: e.target.value })} aria-label="Quantidade prevista" />
                      </label>
                      <label>
                        <span className="xl:hidden block text-[12px] text-grafite-500 mb-1">Já executado</span>
                        <Entrada type="number" min={0} inputMode="decimal" value={l.executadoAntes} onChange={(e) => mudaLinha(l.id, { executadoAntes: e.target.value })} placeholder="0" aria-label="Já executado antes do sistema" />
                      </label>
                      <button
                        type="button"
                        disabled={travado}
                        onClick={() => setLinhas((ls) => ls.filter((x) => x.id !== l.id))}
                        title={travado ? 'Já tem produção lançada no RDO' : 'Remover serviço'}
                        aria-label="Remover serviço"
                        className="col-span-2 justify-self-end md:col-span-1 md:col-start-5 md:row-start-1 md:justify-self-auto md:w-9 md:px-0 xl:col-start-auto xl:row-start-auto inline-flex items-center justify-center gap-1.5 h-10 px-2 rounded-full text-[13px] text-grafite-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-grafite-500"
                      >
                        {travado ? <Lock className="size-4" /> : <Trash2 className="size-4" />}
                        <span className="md:hidden">{travado ? 'Tem produção no RDO' : 'Remover'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
              <datalist id="nomes-servico">
                {nomesServico.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              <div className={cx('flex flex-wrap items-center gap-3', linhas.length > 0 && 'mt-3')}>
                <Botao
                  icone={Plus}
                  disabled={!obra.frentes.length}
                  onClick={() => setLinhas((ls) => [...ls, { id: uid(), frente: obra.frentes[0] ?? '', nome: '', unidade: 'm³', previsto: '', executadoAntes: '' }])}
                >
                  Adicionar serviço
                </Botao>
                {!obra.frentes.length && <span className="text-[13px] text-grafite-500">Crie uma frente de serviço primeiro.</span>}
              </div>
            </Secao>

            <Secao titulo="Encarregado responsável" descricao="Quem faz a chamada e o RDO desta obra pelo celular. O escritório sempre vê tudo.">
              {encarregadosAL.length + pendentesAL.length + convitesAL.length > 0 ? (
                <div className="divide-y divide-separador -my-1">
                  {encarregadosAL.map((u) => {
                    const outras = dados.obras.filter((o) => o.id !== obra.id && u.obraIds?.includes(o.id) && !o.encerrada).map((o) => o.nome)
                    return (
                      <label key={u.id} className="flex items-center gap-3 py-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={encarregadoIds.includes(u.id)}
                          onChange={(e) => setEncarregadoIds((ids) => (e.target.checked ? [...ids, u.id] : ids.filter((x) => x !== u.id)))}
                          className="size-[18px] accent-grafite-900 shrink-0"
                        />
                        <Pessoa u={u} detalhe={outras.length ? `também em ${outras.join(', ')}` : undefined} />
                      </label>
                    )
                  })}
                  {pendentesAL.map((c) => (
                    <div key={c.id} className="py-2.5 flex pl-[30px]">
                      <Pessoa u={c} detalhe="convite enviado, ainda não aceito" />
                    </div>
                  ))}
                  {convitesAL.map((p) => (
                    <div key={p.email} className="py-2.5 flex pl-[30px]">
                      <Pessoa u={p} detalhe="recebe o convite ao salvar" acao={<Desfazer nome={p.nome} onClick={() => setConvitesAL((xs) => xs.filter((x) => x.email !== p.email))} />} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-grafite-500">Nenhum encarregado da AL cadastrado ainda.</p>
              )}
              {addAL ? (
                <FormAcesso
                  emailsEmUso={emailsEmUso}
                  rotuloBotao="Convidar"
                  onCancelar={() => setAddAL(false)}
                  onAdicionar={(nome, email) => {
                    setConvitesAL((xs) => [...xs, { nome, email }])
                    setAddAL(false)
                  }}
                />
              ) : (
                <Botao variante="fantasma" icone={UserPlus} className="mt-2 -ml-2" onClick={() => setAddAL(true)}>
                  Convidar encarregado novo
                </Botao>
              )}
              {!encarregadoIds.length && !convitesAL.length && !pendentesAL.length && <p className="mt-2 text-[13px] text-grafite-500">Sem encarregado, só o escritório faz a chamada e o RDO desta obra.</p>}
            </Secao>
          </>
        ) : (
          <>
            <Secao titulo="Construtora">
              {contratoAtual ? (
                <div className="flex items-center gap-3">
                  <span className="grid place-items-center size-10 rounded-[11px] bg-grafite-900 text-ouro-400">
                    <Building2 className="size-5" />
                  </span>
                  <div>
                    <div className="font-semibold">{dados.construtoras.find((c) => c.id === contratoAtual.construtoraId)?.nome}</div>
                    <div className="text-[13px] text-grafite-500">A construtora não muda depois que o contrato é criado.</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {dados.construtoras.length > 0 && (
                    <Campo rotulo="Construtora">
                      <Selecao
                        value={construtoraNova ? NOVA_CONSTRUTORA : contrato.construtoraId}
                        onChange={(e) => {
                          if (e.target.value === NOVA_CONSTRUTORA) setConstrutoraNova({ id: uid(), nome: '', cnpj: '', pix: '' })
                          else {
                            setConstrutoraNova(null)
                            setContrato((k) => ({ ...k, construtoraId: e.target.value }))
                          }
                        }}
                      >
                        {dados.construtoras.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                        <option value={NOVA_CONSTRUTORA}>+ Nova construtora</option>
                      </Selecao>
                    </Campo>
                  )}
                  {construtoraNova && (
                    <div className="grid sm:grid-cols-3 gap-4">
                      <Campo rotulo="Nome da construtora" className="sm:col-span-3">
                        <Entrada value={construtoraNova.nome} onChange={(e) => setConstrutoraNova({ ...construtoraNova, nome: e.target.value })} placeholder="Ex.: Construtora Alfa Ltda" />
                      </Campo>
                      <Campo rotulo="CNPJ" className="sm:col-span-1">
                        <Entrada value={construtoraNova.cnpj} onChange={(e) => setConstrutoraNova({ ...construtoraNova, cnpj: e.target.value })} inputMode="numeric" placeholder="00.000.000/0000-00" />
                      </Campo>
                      <Campo rotulo="Chave PIX para pagamento" className="sm:col-span-2">
                        <Entrada value={construtoraNova.pix} onChange={(e) => setConstrutoraNova({ ...construtoraNova, pix: e.target.value })} />
                      </Campo>
                    </div>
                  )}
                </div>
              )}
            </Secao>

            <Secao titulo="Contrato" descricao="Como a AL paga a construtora. Dá para usar os dois tipos, conforme a obra.">
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <Opcao
                    ativa={empreitada}
                    titulo="Empreitada"
                    texto="Preço fechado. A construtora lança o serviço medido e o saldo é o valor do contrato menos o que já foi pago."
                    onClick={() => setContrato((k) => ({ ...k, modalidade: 'empreitada' }))}
                  />
                  <Opcao
                    ativa={!empreitada}
                    titulo="Administração"
                    texto="A AL reembolsa os gastos que a construtora lança na semana. O valor é um orçamento estimado."
                    onClick={() => setContrato((k) => ({ ...k, modalidade: 'administracao' }))}
                  />
                </div>
                <Campo rotulo="Descrição">
                  <Entrada
                    value={contrato.descricao}
                    onChange={(e) => setContrato((k) => ({ ...k, descricao: e.target.value }))}
                    placeholder={empreitada ? 'Ex.: Estrutura e alvenaria, pagamento por serviço medido' : 'Ex.: Execução do galpão, a AL reembolsa os gastos da semana'}
                  />
                </Campo>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Campo rotulo={empreitada ? 'Valor do contrato (R$)' : 'Orçamento estimado (R$)'} dica={num(valorTxt) > 0 ? dinheiro(num(valorTxt)) : undefined}>
                    <Entrada type="number" min={0} step={1000} inputMode="decimal" value={valorTxt} onChange={(e) => setValorTxt(e.target.value)} />
                  </Campo>
                  <Campo rotulo="Retenção técnica (%)" dica="Parte de cada pagamento que fica guardada até a entrega da obra.">
                    <Entrada type="number" min={0} max={30} step={0.5} inputMode="decimal" value={retencaoTxt} onChange={(e) => setRetencaoTxt(e.target.value)} />
                  </Campo>
                </div>
              </div>
            </Secao>

            <Secao titulo="Acesso da construtora" descricao="Quem lança os gastos da semana. Cada pessoa vê só as obras da construtora liberadas para ela, nunca as de outras construtoras.">
              {responsaveis.length + encarregadosConstrutora.length + pendentesConstrutora.length + convitesConstrutora.length > 0 ? (
                <div className="divide-y divide-separador -my-1">
                  {responsaveis.map((u) => (
                    <div key={u.id} className="flex items-center gap-3 py-2.5">
                      <input type="checkbox" checked disabled aria-label={`${u.nome} vê todas as obras`} className="size-[18px] accent-grafite-900 shrink-0 opacity-50" />
                      <Pessoa u={u} detalhe="responsável: vê todas as obras da construtora" />
                    </div>
                  ))}
                  {encarregadosConstrutora.map((u) => (
                    <label key={u.id} className="flex items-center gap-3 py-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={encConstrutoraIds.includes(u.id)}
                        onChange={(e) => setEncConstrutoraIds((ids) => (e.target.checked ? [...ids, u.id] : ids.filter((x) => x !== u.id)))}
                        className="size-[18px] accent-grafite-900 shrink-0"
                      />
                      <Pessoa u={u} detalhe={alcance(u, dados)} />
                    </label>
                  ))}
                  {pendentesConstrutora.map((c) => (
                    <div key={c.id} className="py-2.5 flex pl-[30px]">
                      <Pessoa u={c} detalhe="convite enviado, ainda não aceito" />
                    </div>
                  ))}
                  {convitesConstrutora.map((p) => (
                    <div key={p.email} className="py-2.5 flex pl-[30px]">
                      <Pessoa u={p} detalhe="recebe o convite ao salvar" acao={<Desfazer nome={p.nome} onClick={() => setConvitesConstrutora((xs) => xs.filter((x) => x.email !== p.email))} />} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-grafite-500">Ninguém da construtora tem acesso a esta obra ainda. Sem acesso, ela não consegue lançar os gastos (dá para convidar depois).</p>
              )}
              {addConstrutora ? (
                <FormAcesso
                  emailsEmUso={emailsEmUso}
                  rotuloBotao="Convidar"
                  onCancelar={() => setAddConstrutora(false)}
                  onAdicionar={(nome, email) => {
                    setConvitesConstrutora((xs) => [...xs, { nome, email }])
                    setAddConstrutora(false)
                  }}
                />
              ) : (
                <Botao variante="fantasma" icone={UserPlus} className="mt-2 -ml-2" onClick={() => setAddConstrutora(true)}>
                  Convidar encarregado da construtora
                </Botao>
              )}
            </Secao>
          </>
        )}

        {existente && (
          <Secao titulo={existente.encerrada ? 'Obra encerrada' : 'Encerrar obra'}>
            {existente.encerrada ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] text-grafite-700">Encerrada em {fmtData(existente.encerrada)}. Não aparece na chamada, no RDO nem nos cadastros de equipe e frota.</p>
                <Botao onClick={() => dados.reabrirObra(existente.id)}>Reabrir obra</Botao>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] text-grafite-700 max-w-md">A obra sai da chamada, do RDO e dos cadastros de equipe e frota. O histórico continua guardado e dá para reabrir depois.</p>
                <Botao variante="perigo" onClick={() => setEncerrar(true)}>
                  Encerrar obra
                </Botao>
              </div>
            )}
          </Secao>
        )}

        {tentou && erros.length > 0 && (
          <div role="alert" className="rounded-[14px] bg-red-50 px-4 py-3 text-[14px] text-red-800">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="size-4" /> Falta pouco para salvar:
            </div>
            <ul className="mt-1.5 ml-6 list-disc space-y-0.5">
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pb-4">
          <Botao variante="fantasma" tamanho="lg" onClick={() => navigate('/obras')}>
            Cancelar
          </Botao>
          <Botao variante="primario" tamanho="lg" onClick={salvar}>
            {novo ? 'Cadastrar obra' : 'Salvar alterações'}
          </Botao>
        </div>
      </div>

      {encerrar && existente && <ModalEncerrar obra={existente} onFechar={() => setEncerrar(false)} onEncerrada={() => navigate('/obras')} />}
      {enviar && (
        <Modal
          aberto
          onFechar={() => navigate('/obras')}
          titulo={enviar.length === 1 ? 'Envie o convite' : 'Envie os convites'}
          rodape={
            <Botao variante="escuro" onClick={() => navigate('/obras')}>
              Concluir
            </Botao>
          }
        >
          <p className="text-[15px] text-grafite-700 leading-snug">A obra foi salva. Para entrar, cada pessoa abre o próprio link e escolhe a senha. Os convites também ficam em Usuários → Convites.</p>
          <div className="mt-4 space-y-5">
            {enviar.map((c) => (
              <div key={c.id}>
                <div className="mb-2 px-1">
                  <div className="text-[15px] font-semibold">{c.nome}</div>
                  <div className="text-[13px] text-grafite-500">{c.email}</div>
                </div>
                <EnviarConvite convite={c} />
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}

function ModalEncerrar({ obra, onFechar, onEncerrada }: { obra: Obra; onFechar: () => void; onEncerrada: () => void }) {
  const dados = useStore()
  const [data, setData] = useState(hoje() < obra.inicio ? obra.inicio : hoje())
  const equipe = dados.funcionarios.filter((f) => f.ativo && f.obraId === obra.id).length
  const frota = dados.equipamentos.filter((e) => e.ativo && e.obraId === obra.id).length
  const contrato = dados.contratos.find((c) => c.obraId === obra.id)
  const pendentes = contrato ? dados.lancamentos.filter((l) => l.contratoId === contrato.id && l.status !== 'pago' && l.status !== 'recusado').length : 0
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo="Encerrar obra"
      rodape={
        <>
          <Botao variante="fantasma" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao
            variante="perigo"
            disabled={!data}
            onClick={() => {
              dados.encerrarObra(obra.id, data)
              onEncerrada()
            }}
          >
            Encerrar obra
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-[15px]">
          <b>{obra.nome}</b> sai da chamada, do RDO e dos cadastros de equipe e frota. O histórico fica guardado.
        </p>
        <Campo rotulo="Data de encerramento">
          <Entrada type="date" value={data} min={obra.inicio} max={hoje()} onChange={(e) => setData(e.target.value)} />
        </Campo>
        {equipe > 0 && <Aviso>{equipe === 1 ? '1 pessoa da equipe ainda está' : `${equipe} pessoas da equipe ainda estão`} nesta obra. Mude a obra delas em Equipe para continuar fazendo a chamada.</Aviso>}
        {frota > 0 && <Aviso>{frota === 1 ? '1 máquina ainda está' : `${frota} máquinas ainda estão`} nesta obra. Mude a obra em Máquinas.</Aviso>}
        {pendentes > 0 && <Aviso>{pendentes === 1 ? 'Há 1 lançamento' : `Há ${pendentes} lançamentos`} da construtora ainda não pago. Continua em Construtoras para aprovar e pagar.</Aviso>}
      </div>
    </Modal>
  )
}
