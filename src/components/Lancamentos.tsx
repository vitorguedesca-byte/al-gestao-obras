import { useRef, useState, type ReactNode } from 'react'
import { Camera, Check, FileText, MessageSquare, Paperclip, Pencil, Send, ShieldAlert, Trash2, Undo2, X } from 'lucide-react'
import type { Anexo, Lancamento, TipoLancamento } from '../types'
import { useStore, useUsuario } from '../store/store'
import { precisaDiretoria } from '../lib/calculos'
import { ehExterno, permissoesDe } from '../lib/acesso'
import { fmtCurta, fmtData, fmtMomento, hoje } from '../lib/datas'
import { dinheiro } from '../lib/formato'
import { lerAnexo } from '../lib/anexos'
import { AreaTexto, Aviso, Botao, Campo, cx, Entrada, Modal } from './ui'
import { IconeTipo, SeloStatus, TIPOS } from './status'

export function LinhaLancamento({ l, onAbrir, acoes }: { l: Lancamento; onAbrir: () => void; acoes?: ReactNode }) {
  const dados = useStore()
  const diretoria = precisaDiretoria(dados, l)
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-fundo/60 transition-colors">
      <button onClick={onAbrir} className="flex items-center gap-3 min-w-0 flex-1 text-left">
        <IconeTipo tipo={l.tipo} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-[15px] leading-snug truncate">{l.descricao}</div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-grafite-500 mt-0.5">
            <span>{TIPOS[l.tipo].rotulo}</span>
            <span>{fmtCurta(l.data)}</span>
            {l.anexos.length > 0 ? (
              <span className="inline-flex items-center gap-0.5">
                <Paperclip className="size-3" />
                {l.anexos.length}
              </span>
            ) : (
              <span className="text-orange-700">sem anexo</span>
            )}
            {l.comentarios.length > 0 && (
              <span className="inline-flex items-center gap-0.5">
                <MessageSquare className="size-3" />
                {l.comentarios.length}
              </span>
            )}
            {diretoria && (
              <span className="inline-flex items-center gap-0.5 text-red-700 font-semibold">
                <ShieldAlert className="size-3" /> diretoria
              </span>
            )}
          </div>
          {l.motivo && (l.status === 'ajuste' || l.status === 'recusado') && <div className="text-xs text-orange-800 mt-1">Motivo: {l.motivo}</div>}
        </div>
        <div className="text-right shrink-0">
          <div className="font-bold">{dinheiro(l.valor)}</div>
          <div className="mt-1">
            <SeloStatus status={l.status} />
          </div>
        </div>
      </button>
      {acoes && <div className="flex gap-1.5 shrink-0">{acoes}</div>}
    </div>
  )
}

export function MiniaturaAnexo({ a }: { a: Anexo }) {
  if (a.tipo === 'imagem' && a.dataUrl)
    return (
      <a href={a.dataUrl} target="_blank" rel="noreferrer" className="block">
        <img src={a.dataUrl} alt={a.nome} className="size-20 rounded-lg object-cover border border-black/10" />
      </a>
    )
  return (
    <div className="flex items-center gap-2 rounded-lg border border-black/10 bg-fundo px-2.5 py-2 text-xs max-w-[220px]" title={a.nome}>
      <FileText className="size-4 shrink-0 text-grafite-500" />
      <span className="truncate">{a.nome}</span>
    </div>
  )
}

export function DetalheLancamento({ id, onFechar, onEditar }: { id: string | null; onFechar: () => void; onEditar?: (l: Lancamento) => void }) {
  const usuario = useUsuario()
  const dados = useStore()
  const { decidir, comentar, excluirLancamento, reenviar } = dados
  const l = dados.lancamentos.find((x) => x.id === id)
  const [acao, setAcao] = useState<null | 'ajuste' | 'recusado'>(null)
  const [motivo, setMotivo] = useState('')
  const [texto, setTexto] = useState('')
  if (!l || !usuario) return null
  const ehAL = !ehExterno(usuario.perfil)
  const pode = permissoesDe(usuario, dados.permissoes)
  const pendente = l.status === 'enviado' || l.status === 'ajuste'
  const soDiretoria = l.valor > dados.config.limiteDiretoria && !pode.has('aprovar_alto')
  const podeDecidir = pode.has('aprovar') && pendente && !soDiretoria
  const fechar = () => {
    setAcao(null)
    setMotivo('')
    setTexto('')
    onFechar()
  }
  const confirmar = () => {
    if (!acao || !motivo.trim()) return
    decidir(l.id, acao, motivo.trim())
    setAcao(null)
    setMotivo('')
  }
  const enviarComentario = () => {
    if (!texto.trim()) return
    comentar(l.id, texto.trim())
    setTexto('')
  }

  let rodape: ReactNode = null
  if (podeDecidir && !acao)
    rodape = (
      <>
        <Botao variante="perigo" icone={X} onClick={() => setAcao('recusado')}>
          Recusar
        </Botao>
        <Botao icone={Undo2} onClick={() => setAcao('ajuste')}>
          Pedir ajuste
        </Botao>
        <Botao variante="sucesso" icone={Check} onClick={() => decidir(l.id, 'aprovado')}>
          Aprovar
        </Botao>
      </>
    )
  else if (podeDecidir && acao)
    rodape = (
      <>
        <Botao variante="fantasma" onClick={() => setAcao(null)}>
          Voltar
        </Botao>
        <Botao variante={acao === 'recusado' ? 'perigo' : 'escuro'} disabled={!motivo.trim()} onClick={confirmar}>
          {acao === 'recusado' ? 'Confirmar recusa' : 'Enviar pedido de ajuste'}
        </Botao>
      </>
    )
  else if (ehAL && pode.has('aprovar') && pendente && soDiretoria)
    rodape = <p className="text-[13px] text-grafite-500 mr-auto">Acima de {dinheiro(dados.config.limiteDiretoria)}: quem aprova é a diretoria.</p>
  else if (!ehAL && l.status === 'rascunho')
    rodape = (
      <>
        <Botao
          variante="perigo"
          icone={Trash2}
          onClick={() => {
            excluirLancamento(l.id)
            fechar()
          }}
        >
          Excluir
        </Botao>
        <Botao icone={Pencil} onClick={() => onEditar?.(l)}>
          Editar
        </Botao>
      </>
    )
  else if (!ehAL && l.status === 'ajuste')
    rodape = (
      <>
        <Botao icone={Pencil} onClick={() => onEditar?.(l)}>
          Corrigir
        </Botao>
        <Botao variante="primario" icone={Send} onClick={() => reenviar(l.id)}>
          Reenviar para a AL
        </Botao>
      </>
    )

  return (
    <Modal aberto={!!id} onFechar={fechar} titulo="Lançamento" rodape={rodape} largo>
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <IconeTipo tipo={l.tipo} />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-lg leading-snug">{l.descricao}</div>
            <div className="text-sm text-grafite-500">
              {TIPOS[l.tipo].rotulo} · {fmtData(l.data)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold">{dinheiro(l.valor)}</div>
            <SeloStatus status={l.status} />
          </div>
        </div>

        {precisaDiretoria(dados, l) && (
          <Aviso tom="vermelho" icone={ShieldAlert}>
            Valor acima de {dinheiro(dados.config.limiteDiretoria)}: pela regra configurada, precisa do ok da diretoria.
          </Aviso>
        )}
        {l.motivo && (l.status === 'ajuste' || l.status === 'recusado') && (
          <Aviso tom={l.status === 'recusado' ? 'vermelho' : 'ouro'} icone={Undo2}>
            <b>{l.status === 'recusado' ? 'Recusado' : 'Ajuste pedido'}:</b> {l.motivo}
          </Aviso>
        )}

        {acao && (
          <Campo rotulo={acao === 'recusado' ? 'Por que está recusando?' : 'O que a construtora precisa ajustar?'}>
            <AreaTexto autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={acao === 'ajuste' ? 'Ex.: falta a foto da nota fiscal' : 'Ex.: serviço fora do escopo do contrato'} />
          </Campo>
        )}

        <section>
          <h4 className="text-xs font-bold uppercase tracking-wide text-grafite-500 mb-2">Anexos</h4>
          {l.anexos.length ? (
            <div className="flex flex-wrap gap-2">
              {l.anexos.map((a) => (
                <MiniaturaAnexo key={a.id} a={a} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-orange-700">Nenhum anexo. Esperado: {TIPOS[l.tipo].anexo.toLowerCase()}.</p>
          )}
        </section>

        <section>
          <h4 className="text-xs font-bold uppercase tracking-wide text-grafite-500 mb-2">Conversa</h4>
          <div className="space-y-2">
            {l.comentarios.map((c) => (
              <div key={c.id} className={cx('rounded-xl px-3 py-2 text-sm max-w-[85%]', c.lado === 'al' ? 'bg-grafite-900 text-white' : 'bg-ouro-100 ml-auto')}>
                <div className={cx('text-[11px] font-semibold mb-0.5', c.lado === 'al' ? 'text-ouro-400' : 'text-ouro-700')}>
                  {c.por} · {fmtMomento(c.em)}
                </div>
                {c.texto}
              </div>
            ))}
            {!l.comentarios.length && <p className="text-sm text-grafite-500">Sem mensagens. Use este espaço em vez do WhatsApp: fica registrado junto do lançamento.</p>}
          </div>
          <div className="flex gap-2 mt-3">
            <Entrada value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && enviarComentario()} placeholder="Escrever mensagem…" />
            <Botao variante="escuro" icone={Send} onClick={enviarComentario} aria-label="Enviar mensagem" />
          </div>
        </section>

        <section>
          <h4 className="text-xs font-bold uppercase tracking-wide text-grafite-500 mb-2">Histórico</h4>
          <ol className="relative border-l-2 border-grafite-300/50 ml-1.5 space-y-2.5">
            {l.historico.map((h, i) => (
              <li key={i} className="pl-4 relative text-sm">
                <span className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-white border-2 border-ouro-500" />
                <span className="font-semibold">{h.por}</span> {h.acao.charAt(0).toLowerCase() + h.acao.slice(1)}
                <span className="text-grafite-500"> · {fmtMomento(h.em)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Modal>
  )
}

const TIPOS_ORDEM: TipoLancamento[] = ['mao_de_obra', 'material', 'servico', 'equipamento', 'outros']

export function FormLancamento({ aberto, contratoId, editando, onFechar }: { aberto: boolean; contratoId: string; editando?: Lancamento | null; onFechar: () => void }) {
  const { criarLancamento, editarLancamento } = useStore()
  const [tipo, setTipo] = useState<TipoLancamento>(editando?.tipo ?? 'material')
  const [descricao, setDescricao] = useState(editando?.descricao ?? '')
  const [data, setData] = useState(editando?.data ?? hoje())
  const [valor, setValor] = useState(editando ? String(editando.valor).replace('.', ',') : '')
  const [anexos, setAnexos] = useState<Anexo[]>(editando?.anexos ?? [])
  const [lendo, setLendo] = useState(false)
  const entradaArquivo = useRef<HTMLInputElement>(null)
  const numero = Number(valor.replace(/\./g, '').replace(',', '.'))
  const valido = descricao.trim().length > 2 && numero > 0 && !!data

  const anexar = async (arquivos: FileList | null) => {
    if (!arquivos?.length) return
    setLendo(true)
    try {
      const lidos = await Promise.all([...arquivos].map(lerAnexo))
      setAnexos((a) => [...a, ...lidos])
    } finally {
      setLendo(false)
    }
  }

  const salvar = () => {
    if (!valido) return
    const dadosForm = { contratoId, tipo, descricao: descricao.trim(), data, valor: numero, anexos }
    if (editando) editarLancamento(editando.id, dadosForm)
    else criarLancamento(dadosForm)
    onFechar()
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      titulo={editando ? 'Editar lançamento' : 'Novo lançamento'}
      rodape={
        <>
          <Botao variante="fantasma" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="primario" disabled={!valido || lendo} onClick={salvar}>
            {editando ? 'Salvar alterações' : 'Adicionar à semana'}
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1.5">Tipo</span>
          <div className="flex flex-wrap gap-2">
            {TIPOS_ORDEM.map((t) => {
              const I = TIPOS[t].icone
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTipo(t)}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors',
                    tipo === t ? 'border-grafite-900 bg-grafite-900 text-white' : 'border-grafite-300 text-grafite-700 hover:bg-fundo',
                  )}
                >
                  <I className="size-4" />
                  {TIPOS[t].rotulo}
                </button>
              )
            })}
          </div>
        </div>
        <Campo rotulo="Descrição" dica={tipo === 'servico' ? 'Ex.: Medição: alvenaria 2º pavimento (180 m² × R$ 68,00)' : tipo === 'mao_de_obra' ? 'Ex.: Diárias serventes (6 × 5 dias)' : 'Ex.: Cimento CP-II 50 kg (140 sacos)'}>
          <Entrada value={descricao} onChange={(e) => setDescricao(e.target.value)} autoFocus />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data do gasto">
            <Entrada type="date" value={data} max={hoje()} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <Campo rotulo="Valor (R$)">
            <Entrada inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ''))} />
          </Campo>
        </div>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Comprovantes</span>
          <p className="text-xs text-grafite-500 mb-2">Esperado: {TIPOS[tipo].anexo.toLowerCase()}. No celular, abre a câmera.</p>
          <div className="flex flex-wrap gap-2 items-center">
            {anexos.map((a) => (
              <div key={a.id} className="relative">
                <MiniaturaAnexo a={a} />
                <button
                  type="button"
                  onClick={() => setAnexos((x) => x.filter((y) => y.id !== a.id))}
                  className="absolute -top-1.5 -right-1.5 grid place-items-center size-5 rounded-full bg-grafite-900 text-white"
                  aria-label={`Remover ${a.nome}`}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
            <Botao type="button" icone={Camera} onClick={() => entradaArquivo.current?.click()} disabled={lendo}>
              {lendo ? 'Lendo…' : 'Foto ou arquivo'}
            </Botao>
            <input ref={entradaArquivo} type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={(e) => anexar(e.target.files)} />
          </div>
        </div>
      </div>
    </Modal>
  )
}
