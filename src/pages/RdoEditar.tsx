import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Cloud, CloudRain, FileText, Save, Sun, Users } from 'lucide-react'
import type { Rdo, RdoFrota, Tempo, TurnoClima } from '../types'
import { useStore, useUsuario } from '../store/store'
import { veObra } from '../lib/acesso'
import { acumulado, efetivoDoDia, numeroRdo } from '../lib/calculos'
import { chamadoAberto } from '../lib/maquinas'
import { fmt } from '../lib/datas'
import { numero } from '../lib/formato'
import { AreaTexto, Aviso, Botao, CabecalhoPagina, Cartao, cx, Entrada, TituloSecao, Vazio } from '../components/ui'

const TEMPOS: { id: Tempo; rotulo: string; icone: typeof Sun }[] = [
  { id: 'sol', rotulo: 'Sol', icone: Sun },
  { id: 'nublado', rotulo: 'Nublado', icone: Cloud },
  { id: 'chuva', rotulo: 'Chuva', icone: CloudRain },
]

export default function RdoEditar() {
  const { id } = useParams()
  const dados = useStore()
  const usuario = useUsuario()!
  const original = dados.rdos.find((r) => r.id === id && veObra(usuario, r.obraId))
  if (!original) return <Vazio icone={FileText} titulo="RDO não encontrado" />
  return <Formulario key={original.id} original={original} />
}

function Formulario({ original }: { original: Rdo }) {
  const dados = useStore()
  const navigate = useNavigate()
  const [rdo, setRdo] = useState<Rdo>(original)
  const obra = dados.obras.find((o) => o.id === rdo.obraId)!
  const servicos = dados.servicos.filter((s) => s.obraId === rdo.obraId)
  const efetivo = efetivoDoDia(dados, rdo.obraId, rdo.data)

  const turno = (k: 'manha' | 'tarde', patch: Partial<TurnoClima>) => setRdo((r) => ({ ...r, clima: { ...r.clima, [k]: { ...r.clima[k], ...patch } } }))
  const frota = (eid: string, patch: Partial<RdoFrota>) => setRdo((r) => ({ ...r, frota: r.frota.map((f) => (f.equipamentoId === eid ? { ...f, ...patch } : f)) }))
  /** Última leitura do horímetro/odômetro antes do dia deste RDO. */
  const anterior = (eid: string) => {
    const ls = dados.leituras.filter((l) => l.equipamentoId === eid && l.data < rdo.data)
    return ls.length ? Math.max(...ls.filter((l) => l.data === ls.reduce((a, b) => (b.data > a ? b.data : a), '')).map((l) => l.valor)) : null
  }
  const [salvoEm, setSalvoEm] = useState('')
  const salvar = (concluir: boolean) => {
    dados.salvarRdo({ ...rdo, status: concluir ? 'concluido' : rdo.status })
    if (concluir) navigate(`/rdo/${rdo.id}`)
    else setSalvoEm(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
  }

  return (
    <div className="pb-20">
      <Link to="/rdo" className="inline-flex items-center gap-1 text-sm text-grafite-500 hover:text-grafite-900 mb-3">
        <ArrowLeft className="size-4" /> RDOs
      </Link>
      <CabecalhoPagina titulo={`RDO nº ${numeroRdo(rdo)}`} subtitulo={`${obra.nome} · ${fmt(rdo.data, "EEEE, dd/MM/yyyy")}`} />

      <div className="space-y-6">
        <section>
          <TituloSecao numero="01">Clima</TituloSecao>
          <div className="grid sm:grid-cols-2 gap-3">
            {(['manha', 'tarde'] as const).map((k) => (
              <Cartao key={k} className="p-4">
                <div className="font-semibold mb-2">{k === 'manha' ? 'Manhã' : 'Tarde'}</div>
                <div className="flex gap-2">
                  {TEMPOS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => turno(k, { tempo: t.id, praticavel: t.id === 'chuva' ? false : rdo.clima[k].praticavel })}
                      className={cx('flex-1 flex flex-col items-center gap-1 rounded-lg border py-2 text-xs font-semibold', rdo.clima[k].tempo === t.id ? 'border-grafite-900 bg-grafite-900 text-white' : 'border-grafite-300 text-grafite-700')}
                    >
                      <t.icone className="size-5" />
                      {t.rotulo}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 mt-3 text-sm">
                  <input type="checkbox" className="size-4 accent-grafite-900" checked={rdo.clima[k].praticavel} onChange={(e) => turno(k, { praticavel: e.target.checked })} />
                  Turno praticável (deu para trabalhar)
                </label>
              </Cartao>
            ))}
          </div>
        </section>

        <section>
          <TituloSecao numero="02">Efetivo</TituloSecao>
          {efetivo.apontado ? (
            <Cartao className="p-4 flex items-center gap-3">
              <Users className="size-5 text-grafite-500" />
              <span>
                <b>{efetivo.total} colaboradores</b> vindos da chamada do dia.
              </span>
              <Link to="/apontamento" className="ml-auto text-sm font-semibold text-ouro-700 hover:underline">
                Ajustar chamada
              </Link>
            </Cartao>
          ) : (
            <Aviso icone={Users}>
              A chamada deste dia ainda não foi feita.{' '}
              <Link to="/apontamento" className="font-semibold underline">
                Fazer a chamada
              </Link>{' '}
              e o efetivo entra no RDO sozinho.
            </Aviso>
          )}
        </section>

        <section>
          <TituloSecao numero="03">Produção do dia</TituloSecao>
          <div className="space-y-3">
            {obra.frentes.map((frente) => (
              <Cartao key={frente}>
                <div className="px-4 pt-3 pb-1 text-sm font-bold text-grafite-700">{frente}</div>
                <div className="divide-y divide-black/5">
                  {servicos
                    .filter((s) => s.frente === frente)
                    .map((s) => {
                      const acum = acumulado(dados, s, rdo.data) - (original.producao[s.id] ?? 0) + (rdo.producao[s.id] ?? 0)
                      return (
                        <div key={s.id} className="px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <div className="min-w-0 flex-1 basis-44">
                            <div className="font-medium">{s.nome}</div>
                            <div className="text-xs text-grafite-500">
                              Acumulado {numero(acum)} de {numero(s.previsto)} {s.unidade} ({Math.round((acum / s.previsto) * 100)}%)
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 ml-auto">
                            <Entrada
                              type="number"
                              min={0}
                              inputMode="decimal"
                              aria-label={`${s.nome} (${s.unidade})`}
                              className="w-28 text-right"
                              value={rdo.producao[s.id] ?? ''}
                              onChange={(e) => setRdo((r) => ({ ...r, producao: { ...r.producao, [s.id]: Number(e.target.value) } }))}
                            />
                            <span className="w-14 text-sm text-grafite-500">{s.unidade}</span>
                          </div>
                        </div>
                      )
                    })}
                </div>
              </Cartao>
            ))}
          </div>
        </section>

        <section>
          <TituloSecao numero="04">Frota e diesel</TituloSecao>
          <Cartao>
            <div className="divide-y divide-black/5">
              {rdo.frota.map((f) => {
                const e = dados.equipamentos.find((x) => x.id === f.equipamentoId)!
                return (
                  <div key={f.equipamentoId} className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="min-w-0 flex-1 basis-44">
                      <div className="font-medium">{e.nome}</div>
                      <div className="text-xs text-grafite-500">
                        {e.identificacao} · {e.propriedade === 'proprio' ? 'próprio' : 'locado'}
                      </div>
                      {chamadoAberto(dados, e.id) && (
                        <Link to={`/maquinas/${e.id}`} className="text-xs font-semibold text-red-700 hover:underline">
                          Chamado aberto: {chamadoAberto(dados, e.id)!.descricao.slice(0, 48)}…
                        </Link>
                      )}
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="block">
                        <span className="block text-[11px] font-semibold uppercase text-grafite-500 mb-0.5">Situação</span>
                        <select
                          value={f.status}
                          onChange={(ev) => frota(f.equipamentoId, { status: ev.target.value as RdoFrota['status'] })}
                          className={cx('h-10 rounded-lg border border-grafite-300 px-2 bg-white text-sm', f.status !== 'operando' && 'text-orange-700 font-semibold')}
                        >
                          <option value="operando">Operando</option>
                          <option value="parado">Parado</option>
                          <option value="manutencao">Manutenção</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="block text-[11px] font-semibold uppercase text-grafite-500 mb-0.5">Horas</span>
                        <Entrada type="number" min={0} step={0.5} inputMode="decimal" className="w-[72px] text-right" value={f.horas} onChange={(ev) => frota(f.equipamentoId, { horas: Number(ev.target.value) })} />
                      </label>
                      <label className="block">
                        <span className="block text-[11px] font-semibold uppercase text-grafite-500 mb-0.5">{e.medidor === 'h' ? 'Horímetro final' : 'Km final'}</span>
                        <Entrada
                          type="number"
                          min={0}
                          inputMode="decimal"
                          className="w-[108px] text-right"
                          placeholder={anterior(e.id) !== null ? numero(anterior(e.id)!) : ''}
                          value={f.leituraFinal ?? ''}
                          onChange={(ev) => {
                            const final = ev.target.value ? Number(ev.target.value) : undefined
                            const ant = anterior(e.id)
                            // Com horímetro, as horas do dia saem da diferença entre a leitura final e a anterior.
                            const horas = e.medidor === 'h' && final !== undefined && ant !== null && final >= ant ? Math.round((final - ant) * 2) / 2 : f.horas
                            frota(f.equipamentoId, { leituraFinal: final, horas })
                          }}
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[11px] font-semibold uppercase text-grafite-500 mb-0.5">Diesel (L)</span>
                        <Entrada type="number" min={0} step={5} inputMode="decimal" className="w-[84px] text-right" value={f.diesel || ''} onChange={(ev) => frota(f.equipamentoId, { diesel: Number(ev.target.value) })} />
                      </label>
                    </div>
                  </div>
                )
              })}
            </div>
          </Cartao>
        </section>

        <section>
          <TituloSecao numero="05">Ocorrências e observações</TituloSecao>
          <Cartao className="p-4 space-y-3">
            <AreaTexto value={rdo.ocorrencias} onChange={(e) => setRdo((r) => ({ ...r, ocorrencias: e.target.value }))} placeholder="Acidentes, paralisações, visitas, fiscalização, máquina quebrada, material recebido…" />
            <AreaTexto value={rdo.observacoes} onChange={(e) => setRdo((r) => ({ ...r, observacoes: e.target.value }))} placeholder="Observações para o engenheiro e a diretoria (opcional)" />
          </Cartao>
        </section>
      </div>

      <div className="fixed bottom-16 lg:bottom-0 inset-x-0 lg:left-[252px] z-20 bg-white/95 backdrop-blur border-t border-black/10 print:hidden">
        <div className="mx-auto max-w-6xl px-4 lg:px-8 py-3 flex items-center justify-end gap-2">
          {salvoEm && <span className="text-xs text-emerald-700 font-semibold mr-auto">Salvo às {salvoEm}</span>}
          <Botao icone={Save} onClick={() => salvar(false)}>
            Salvar
          </Botao>
          <Botao variante="primario" icone={FileText} onClick={() => salvar(true)}>
            Concluir e ver relatório
          </Botao>
        </div>
      </div>
    </div>
  )
}
