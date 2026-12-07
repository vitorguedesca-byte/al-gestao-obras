import { useRef, useState, type ReactNode } from 'react'
import { Camera, Trash2, X } from 'lucide-react'
import type { Anexo, DocumentoEquip, Equipamento, Manutencao, PlanoManutencao } from '../types'
import { useStore } from '../store/store'
import { hoje } from '../lib/datas'
import { dinheiro, uid } from '../lib/formato'
import { lerAnexo } from '../lib/anexos'
import { fmtLeitura, leituraAtual, nomeMedidor, planosPadrao, situacaoPlano, textoRestante, TIPOS_DOCUMENTO, unidadeMedidor } from '../lib/maquinas'
import { AreaTexto, Aviso, Botao, Campo, cx, Entrada, Modal, Selecao } from './ui'
import { MiniaturaAnexo } from './Lancamentos'

export function SeletorAnexos({ anexos, onMudar, unico, rotulo = 'Foto ou arquivo' }: { anexos: Anexo[]; onMudar: (a: Anexo[]) => void; unico?: boolean; rotulo?: string }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [lendo, setLendo] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-2">
      {anexos.map((a) => (
        <div key={a.id} className="relative">
          <MiniaturaAnexo a={a} />
          <button type="button" onClick={() => onMudar(anexos.filter((x) => x.id !== a.id))} className="absolute -top-1.5 -right-1.5 grid place-items-center size-5 rounded-full bg-grafite-900 text-white" aria-label={`Remover ${a.nome}`}>
            <X className="size-3" />
          </button>
        </div>
      ))}
      {!(unico && anexos.length) && (
        <Botao type="button" icone={Camera} disabled={lendo} onClick={() => entrada.current?.click()}>
          {lendo ? 'Lendo…' : rotulo}
        </Botao>
      )}
      <input
        ref={entrada}
        type="file"
        accept="image/*,application/pdf"
        multiple={!unico}
        className="hidden"
        onChange={async (e) => {
          const fs = e.target.files
          if (!fs?.length) return
          setLendo(true)
          try {
            const lidos = await Promise.all([...fs].map(lerAnexo))
            onMudar(unico ? lidos.slice(0, 1) : [...anexos, ...lidos])
          } finally {
            setLendo(false)
            e.target.value = ''
          }
        }}
      />
    </div>
  )
}

const Rodape = ({ onCancelar, children }: { onCancelar: () => void; children: ReactNode }) => (
  <>
    <Botao variante="fantasma" onClick={onCancelar}>
      Cancelar
    </Botao>
    {children}
  </>
)

function Segmentado<T extends string>({ valor, opcoes, onMudar }: { valor: T; opcoes: { id: T; rotulo: string }[]; onMudar: (v: T) => void }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" onClick={() => onMudar(o.id)} className={cx('rounded-lg border h-10 text-sm font-semibold', valor === o.id ? 'border-grafite-900 bg-grafite-900 text-white' : 'border-grafite-300 text-grafite-700')}>
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

// ---------- Cadastro da máquina ----------

export function FormMaquina({ inicial, onFechar }: { inicial?: Equipamento; onFechar: () => void }) {
  const dados = useStore()
  const proprias = dados.obras.filter((o) => o.modalidade === 'propria' && (!o.encerrada || o.id === inicial?.obraId))
  const [e, setE] = useState<Equipamento>(
    inicial ?? { id: uid(), nome: '', tipo: '', identificacao: '', propriedade: 'proprio', obraId: proprias[0]?.id ?? '', medidor: 'h', operadorIds: [], ativo: true },
  )
  const [leitura, setLeitura] = useState('')
  const novo = !inicial
  const muda = <K extends keyof Equipamento>(k: K, v: Equipamento[K]) => setE((x) => ({ ...x, [k]: v }))
  const loc = e.locacao ?? { locadora: '', valor: 0, periodo: 'mes' as const, fim: hoje() }
  const mudaLoc = (patch: Partial<typeof loc>) => setE((x) => ({ ...x, locacao: { ...loc, ...patch } }))
  const operadores = dados.funcionarios.filter((f) => f.ativo && (/Operador|Motorista/i.test(f.funcao) || e.operadorIds.includes(f.id)))
  const tipos = [...new Set(dados.equipamentos.map((x) => x.tipo))]
  const valido = e.nome.trim() && e.tipo.trim() && e.identificacao.trim() && (e.propriedade === 'proprio' || (loc.locadora.trim() && loc.valor > 0 && loc.fim))

  return (
    <Modal
      aberto
      largo
      onFechar={onFechar}
      titulo={novo ? 'Nova máquina' : 'Editar máquina'}
      rodape={
        <Rodape onCancelar={onFechar}>
          <Botao
            variante="primario"
            disabled={!valido}
            onClick={() => {
              const final: Equipamento = { ...e, nome: e.nome.trim(), tipo: e.tipo.trim(), identificacao: e.identificacao.trim(), locacao: e.propriedade === 'locado' ? loc : undefined }
              dados.salvarEquipamento(final, novo ? Number(leitura) || 0 : undefined)
              onFechar()
            }}
          >
            Salvar
          </Botao>
        </Rodape>
      }
    >
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <Campo rotulo="Nome">
            <Entrada value={e.nome} onChange={(ev) => muda('nome', ev.target.value)} placeholder="Ex.: Escavadeira hidráulica" autoFocus={novo} />
          </Campo>
          <Campo rotulo="Tipo">
            <Entrada value={e.tipo} onChange={(ev) => muda('tipo', ev.target.value)} list="tipos-maquina" placeholder="Ex.: Escavadeira, Caminhão" />
            <datalist id="tipos-maquina">
              {tipos.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Campo>
          <Campo rotulo="Identificação" dica="Marca e modelo, nº de série ou placa">
            <Entrada value={e.identificacao} onChange={(ev) => muda('identificacao', ev.target.value)} />
          </Campo>
          <Campo rotulo="Ano">
            <Entrada type="number" value={e.ano ?? ''} onChange={(ev) => muda('ano', ev.target.value ? Number(ev.target.value) : undefined)} />
          </Campo>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <span className="block text-sm font-medium text-grafite-700 mb-1">Controle de uso</span>
            <Segmentado
              valor={e.medidor}
              onMudar={(v) => muda('medidor', v)}
              opcoes={[
                { id: 'h', rotulo: 'Horímetro (h)' },
                { id: 'km', rotulo: 'Odômetro (km)' },
              ]}
            />
          </div>
          <Campo rotulo="Obra onde está">
            <Selecao value={e.obraId} onChange={(ev) => muda('obraId', ev.target.value)}>
              {proprias.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </Selecao>
          </Campo>
        </div>
        {novo && (
          <Campo rotulo={`${nomeMedidor(e.medidor)} hoje (${unidadeMedidor(e.medidor)})`} dica="A leitura do painel da máquina neste momento. Os planos preventivos começam a contar daqui.">
            <Entrada type="number" min={0} value={leitura} onChange={(ev) => setLeitura(ev.target.value)} />
          </Campo>
        )}
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Propriedade</span>
          <Segmentado
            valor={e.propriedade}
            onMudar={(v) => muda('propriedade', v)}
            opcoes={[
              { id: 'proprio', rotulo: 'Própria' },
              { id: 'locado', rotulo: 'Locada' },
            ]}
          />
        </div>
        {e.propriedade === 'locado' && (
          <div className="grid sm:grid-cols-2 gap-3 rounded-lg bg-fundo p-3">
            <Campo rotulo="Locadora">
              <Entrada value={loc.locadora} onChange={(ev) => mudaLoc({ locadora: ev.target.value })} />
            </Campo>
            <Campo rotulo="Fim do contrato">
              <Entrada type="date" value={loc.fim} onChange={(ev) => mudaLoc({ fim: ev.target.value })} />
            </Campo>
            <Campo rotulo="Valor da locação (R$)">
              <Entrada type="number" min={0} step={100} value={loc.valor || ''} onChange={(ev) => mudaLoc({ valor: Number(ev.target.value) })} />
            </Campo>
            <Campo rotulo="Cobrança">
              <Selecao value={loc.periodo} onChange={(ev) => mudaLoc({ periodo: ev.target.value as 'dia' | 'mes' })}>
                <option value="mes">Por mês</option>
                <option value="dia">Por dia</option>
              </Selecao>
            </Campo>
          </div>
        )}
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Operadores autorizados</span>
          <div className="grid sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto rounded-lg border border-grafite-300/70 p-2">
            {operadores.map((f) => (
              <label key={f.id} className="flex items-center gap-2 text-sm px-1 py-1">
                <input
                  type="checkbox"
                  className="size-4 accent-grafite-900"
                  checked={e.operadorIds.includes(f.id)}
                  onChange={(ev) => muda('operadorIds', ev.target.checked ? [...e.operadorIds, f.id] : e.operadorIds.filter((x) => x !== f.id))}
                />
                <span>
                  {f.nome} <span className="text-grafite-500">· {f.funcao}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        {novo && e.tipo.trim() && (
          <Aviso tom="azul">
            Vou criar os planos preventivos sugeridos para "{e.tipo.trim()}": {planosPadrao(e.tipo).map(([n, i, u]) => `${n} a cada ${fmtLeitura(i, u)}`).join('; ')}. Ajuste os intervalos conforme o manual do fabricante.
          </Aviso>
        )}
        {!novo && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-grafite-900" checked={e.ativo} onChange={(ev) => muda('ativo', ev.target.checked)} />
            Ativa (desmarque quando a máquina for vendida ou devolvida)
          </label>
        )}
      </div>
    </Modal>
  )
}

// ---------- Leitura do horímetro ----------

export function ModalLeitura({ equipamento, onFechar }: { equipamento: Equipamento; onFechar: () => void }) {
  const dados = useStore()
  const atual = leituraAtual(dados, equipamento.id)
  const [data, setData] = useState(hoje())
  const [valor, setValor] = useState('')
  const n = Number(valor)
  const u = unidadeMedidor(equipamento.medidor)
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={`Lançar leitura do ${nomeMedidor(equipamento.medidor).toLowerCase()}`}
      rodape={
        <Rodape onCancelar={onFechar}>
          <Botao
            variante="primario"
            disabled={!(n > 0)}
            onClick={() => {
              dados.lancarLeitura(equipamento.id, data, n)
              onFechar()
            }}
          >
            Salvar leitura
          </Botao>
        </Rodape>
      }
    >
      <div className="space-y-4">
        {atual && (
          <p className="text-sm text-grafite-500">
            Última leitura: <b className="text-grafite-900">{fmtLeitura(atual.valor, equipamento.medidor)}</b> em {atual.data.split('-').reverse().join('/')}.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo={`Leitura (${u})`}>
            <Entrada type="number" min={0} value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
          </Campo>
          <Campo rotulo="Data">
            <Entrada type="date" value={data} max={hoje()} onChange={(e) => setData(e.target.value)} />
          </Campo>
        </div>
        {atual && n > 0 && n < atual.valor && <Aviso tom="vermelho">A leitura é menor que a anterior. Confira o painel; se o horímetro foi trocado, anote nas observações da próxima manutenção.</Aviso>}
        <p className="text-xs text-grafite-500">Normalmente a leitura entra pelo RDO, no fim do dia. Use aqui para máquinas fora de RDO ou para corrigir.</p>
      </div>
    </Modal>
  )
}

// ---------- Manutenção preventiva feita ----------

export function ModalPreventiva({ equipamento, planoInicialId, onFechar }: { equipamento: Equipamento; planoInicialId?: string; onFechar: () => void }) {
  const dados = useStore()
  const planos = dados.planos.filter((p) => p.equipamentoId === equipamento.id)
  const atual = leituraAtual(dados, equipamento.id)?.valor ?? 0
  const [sel, setSel] = useState<Set<string>>(
    () => new Set(planoInicialId ? [planoInicialId] : planos.filter((p) => situacaoPlano(dados, p).status !== 'em_dia').map((p) => p.id)),
  )
  const [data, setData] = useState(hoje())
  const [leitura, setLeitura] = useState(String(atual))
  const [descricao, setDescricao] = useState('')
  const [responsavel, setResponsavel] = useState('')
  const [custo, setCusto] = useState('')
  const [anexos, setAnexos] = useState<Anexo[]>([])
  const nomes = planos.filter((p) => sel.has(p.id)).map((p) => p.nome)
  const alternar = (id: string) =>
    setSel((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo="Registrar manutenção preventiva"
      rodape={
        <Rodape onCancelar={onFechar}>
          <Botao
            variante="primario"
            disabled={!sel.size || !(Number(leitura) > 0)}
            onClick={() => {
              dados.registrarPreventiva({
                equipamentoId: equipamento.id,
                data,
                leitura: Number(leitura),
                planoIds: [...sel],
                descricao: descricao.trim() || nomes.join(' + '),
                responsavel: responsavel.trim() || undefined,
                custo: custo ? Number(custo) : undefined,
                anexos,
              })
              onFechar()
            }}
          >
            Registrar
          </Botao>
        </Rodape>
      }
    >
      <div className="space-y-4">
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">O que foi feito</span>
          <div className="space-y-1.5">
            {planos.map((p) => {
              const s = situacaoPlano(dados, p)
              return (
                <label key={p.id} className={cx('flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm', sel.has(p.id) ? 'border-grafite-900' : 'border-grafite-300/70')}>
                  <input type="checkbox" className="size-4 accent-grafite-900" checked={sel.has(p.id)} onChange={() => alternar(p.id)} />
                  <span className="flex-1">{p.nome}</span>
                  <span className={cx('text-xs font-semibold', s.status === 'vencida' ? 'text-red-700' : s.status === 'proxima' ? 'text-orange-700' : 'text-grafite-500')}>{textoRestante(s.restante, p.unidade)}</span>
                </label>
              )
            })}
            {!planos.length && <p className="text-sm text-grafite-500">Esta máquina não tem planos preventivos. Crie um plano primeiro.</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data">
            <Entrada type="date" value={data} max={hoje()} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <Campo rotulo={`${nomeMedidor(equipamento.medidor)} (${unidadeMedidor(equipamento.medidor)})`}>
            <Entrada type="number" min={0} value={leitura} onChange={(e) => setLeitura(e.target.value)} />
          </Campo>
        </div>
        <Campo rotulo="Descrição (opcional)">
          <Entrada value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder={nomes.join(' + ') || 'Ex.: troca de óleo e filtros'} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Quem fez">
            <Entrada value={responsavel} onChange={(e) => setResponsavel(e.target.value)} placeholder="Oficina própria, mecânico…" />
          </Campo>
          <Campo rotulo="Custo (R$)">
            <Entrada type="number" min={0} step={0.01} value={custo} onChange={(e) => setCusto(e.target.value)} />
          </Campo>
        </div>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Nota ou ordem de serviço</span>
          <SeletorAnexos anexos={anexos} onMudar={setAnexos} />
        </div>
      </div>
    </Modal>
  )
}

// ---------- Chamado corretivo ----------

export function ModalChamado({ equipamento, onFechar }: { equipamento: Equipamento; onFechar: () => void }) {
  const dados = useStore()
  const [descricao, setDescricao] = useState('')
  const [data, setData] = useState(hoje())
  const [parada, setParada] = useState(true)
  const [anexos, setAnexos] = useState<Anexo[]>([])
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo="Abrir chamado de manutenção"
      rodape={
        <Rodape onCancelar={onFechar}>
          <Botao
            variante="primario"
            disabled={descricao.trim().length < 4}
            onClick={() => {
              dados.abrirChamado({ equipamentoId: equipamento.id, data, descricao: descricao.trim(), parada, anexos })
              onFechar()
            }}
          >
            Abrir chamado
          </Botao>
        </Rodape>
      }
    >
      <div className="space-y-4">
        <Campo rotulo="O que aconteceu?">
          <AreaTexto value={descricao} onChange={(e) => setDescricao(e.target.value)} autoFocus placeholder="Ex.: vazamento de óleo no cilindro do braço" />
        </Campo>
        <Campo rotulo="Data">
          <Entrada type="date" value={data} max={hoje()} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="size-4 mt-0.5 accent-grafite-900" checked={parada} onChange={(e) => setParada(e.target.checked)} />
          <span>
            <b>Máquina parada</b> até o conserto. Ela entra no RDO como "manutenção" e aparece no painel.
          </span>
        </label>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Fotos do problema</span>
          <SeletorAnexos anexos={anexos} onMudar={setAnexos} rotulo="Tirar foto" />
        </div>
      </div>
    </Modal>
  )
}

export function ModalConcluir({ manutencao, onFechar }: { manutencao: Manutencao; onFechar: () => void }) {
  const dados = useStore()
  const [data, setData] = useState(hoje())
  const [solucao, setSolucao] = useState('')
  const [responsavel, setResponsavel] = useState('')
  const [custo, setCusto] = useState('')
  const [anexos, setAnexos] = useState<Anexo[]>([])
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo="Concluir chamado"
      rodape={
        <Rodape onCancelar={onFechar}>
          <Botao
            variante="sucesso"
            disabled={solucao.trim().length < 3}
            onClick={() => {
              dados.concluirChamado(manutencao.id, { data, solucao: solucao.trim(), responsavel: responsavel.trim() || undefined, custo: custo ? Number(custo) : undefined, anexos })
              onFechar()
            }}
          >
            Concluir e liberar máquina
          </Botao>
        </Rodape>
      }
    >
      <div className="space-y-4">
        <p className="text-sm rounded-lg bg-fundo px-3 py-2">{manutencao.descricao}</p>
        <Campo rotulo="O que foi feito">
          <AreaTexto value={solucao} onChange={(e) => setSolucao(e.target.value)} autoFocus />
        </Campo>
        <div className="grid grid-cols-3 gap-3">
          <Campo rotulo="Data" className="col-span-3 sm:col-span-1">
            <Entrada type="date" value={data} min={manutencao.abertaEm} max={hoje()} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <Campo rotulo="Quem fez" className="col-span-2 sm:col-span-1">
            <Entrada value={responsavel} onChange={(e) => setResponsavel(e.target.value)} />
          </Campo>
          <Campo rotulo="Custo (R$)">
            <Entrada type="number" min={0} step={0.01} value={custo} onChange={(e) => setCusto(e.target.value)} />
          </Campo>
        </div>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Nota ou ordem de serviço</span>
          <SeletorAnexos anexos={anexos} onMudar={setAnexos} />
        </div>
      </div>
    </Modal>
  )
}

// ---------- Plano preventivo ----------

export function ModalPlano({ equipamento, plano, onFechar }: { equipamento: Equipamento; plano?: PlanoManutencao; onFechar: () => void }) {
  const dados = useStore()
  const atual = leituraAtual(dados, equipamento.id)?.valor ?? 0
  const [p, setP] = useState<PlanoManutencao>(plano ?? { id: uid(), equipamentoId: equipamento.id, nome: '', intervalo: equipamento.medidor === 'h' ? 250 : 10000, unidade: equipamento.medidor, ultimaData: hoje(), ultimaLeitura: atual })
  const muda = <K extends keyof PlanoManutencao>(k: K, v: PlanoManutencao[K]) => setP((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={plano ? 'Editar plano preventivo' : 'Novo plano preventivo'}
      rodape={
        <>
          {plano && (
            <Botao
              variante="perigo"
              icone={Trash2}
              className="mr-auto"
              onClick={() => {
                dados.excluirPlano(plano.id)
                onFechar()
              }}
            >
              Excluir
            </Botao>
          )}
          <Rodape onCancelar={onFechar}>
            <Botao
              variante="primario"
              disabled={!p.nome.trim() || !(p.intervalo > 0)}
              onClick={() => {
                dados.salvarPlano({ ...p, nome: p.nome.trim() })
                onFechar()
              }}
            >
              Salvar
            </Botao>
          </Rodape>
        </>
      }
    >
      <div className="space-y-4">
        <Campo rotulo="Serviço">
          <Entrada value={p.nome} onChange={(e) => muda('nome', e.target.value)} placeholder="Ex.: Troca de óleo do motor e filtros" autoFocus={!plano} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Repetir a cada">
            <Entrada type="number" min={1} value={p.intervalo} onChange={(e) => muda('intervalo', Number(e.target.value))} />
          </Campo>
          <Campo rotulo="Unidade">
            <Selecao value={p.unidade} onChange={(e) => muda('unidade', e.target.value as PlanoManutencao['unidade'])}>
              <option value={equipamento.medidor}>{equipamento.medidor === 'h' ? 'horas de uso' : 'km rodados'}</option>
              <option value="dias">dias</option>
            </Selecao>
          </Campo>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Última vez feita em">
            <Entrada type="date" value={p.ultimaData} max={hoje()} onChange={(e) => muda('ultimaData', e.target.value)} />
          </Campo>
          {p.unidade !== 'dias' && (
            <Campo rotulo={`Com ${unidadeMedidor(equipamento.medidor)} em`}>
              <Entrada type="number" min={0} value={p.ultimaLeitura} onChange={(e) => muda('ultimaLeitura', Number(e.target.value))} />
            </Campo>
          )}
        </div>
        <p className="text-xs text-grafite-500">Use o intervalo do manual do fabricante. O alerta aparece quando faltar 10% do intervalo.</p>
      </div>
    </Modal>
  )
}

// ---------- Documento ----------

export function ModalDocumento({ equipamento, doc, onFechar }: { equipamento: Equipamento; doc?: DocumentoEquip; onFechar: () => void }) {
  const dados = useStore()
  const [d, setD] = useState<DocumentoEquip>(doc ?? { id: uid(), equipamentoId: equipamento.id, tipo: equipamento.medidor === 'km' ? 'CRLV' : 'Seguro' })
  const muda = <K extends keyof DocumentoEquip>(k: K, v: DocumentoEquip[K]) => setD((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={doc ? 'Editar documento' : 'Novo documento'}
      rodape={
        <>
          {doc && (
            <Botao
              variante="perigo"
              icone={Trash2}
              className="mr-auto"
              onClick={() => {
                dados.excluirDocumento(doc.id)
                onFechar()
              }}
            >
              Excluir
            </Botao>
          )}
          <Rodape onCancelar={onFechar}>
            <Botao
              variante="primario"
              onClick={() => {
                dados.salvarDocumento({ ...d, descricao: d.descricao?.trim() || undefined, vencimento: d.vencimento || undefined })
                onFechar()
              }}
            >
              Salvar
            </Botao>
          </Rodape>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Tipo">
            <Selecao value={d.tipo} onChange={(e) => muda('tipo', e.target.value)}>
              {TIPOS_DOCUMENTO.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Vencimento" dica="Deixe vazio se não vence">
            <Entrada type="date" value={d.vencimento ?? ''} onChange={(e) => muda('vencimento', e.target.value)} />
          </Campo>
        </div>
        <Campo rotulo="Descrição">
          <Entrada value={d.descricao ?? ''} onChange={(e) => muda('descricao', e.target.value)} placeholder="Ex.: Apólice 55.900.118" />
        </Campo>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Arquivo</span>
          <SeletorAnexos unico anexos={d.anexo ? [d.anexo] : []} onMudar={(a) => muda('anexo', a[0])} rotulo="Foto ou PDF" />
        </div>
      </div>
    </Modal>
  )
}

export const custoTotal = (ms: Manutencao[]) => dinheiro(ms.reduce((a, m) => a + (m.custo ?? 0), 0))
