import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, CalendarClock, Check, FilePlus2, FileText, FileWarning, Gauge, Pencil, Plus, Tractor, Wrench } from 'lucide-react'
import type { DocumentoEquip, Manutencao, PlanoManutencao } from '../types'
import { useStore, useUsuario } from '../store/store'
import { fmtData, hoje } from '../lib/datas'
import { dinheiro, numero } from '../lib/formato'
import { consumoMedio, fmtLeitura, nomeMedidor, resumoMaquina, textoRestante, usoNosRdos, type StatusDoc } from '../lib/maquinas'
import { veObra, veTodasObras } from '../lib/acesso'
import { numeroRdo } from '../lib/calculos'
import { Abas, Aviso, Botao, Cartao, cx, Kpi, TituloSecao, Vazio } from '../components/ui'
import { MiniaturaAnexo } from '../components/Lancamentos'
import { FormMaquina, ModalChamado, ModalConcluir, ModalDocumento, ModalLeitura, ModalPlano, ModalPreventiva } from '../components/MaquinaForms'
import { Chip, IconeMaquina } from './Maquinas'

type Aberto =
  | null
  | { t: 'leitura' }
  | { t: 'preventiva'; planoId?: string }
  | { t: 'chamado' }
  | { t: 'concluir'; m: Manutencao }
  | { t: 'plano'; p?: PlanoManutencao }
  | { t: 'doc'; d?: DocumentoEquip }
  | { t: 'editar' }

const COR_BARRA = { vencida: 'bg-red-600', proxima: 'bg-orange-500', em_dia: 'bg-emerald-600' }
const SITUACAO = { operando: 'Operando', parado: 'Parado', manutencao: 'Manutenção' }
const CHIP_DOC: Record<StatusDoc, 'vermelho' | 'laranja' | 'verde' | 'cinza'> = { vencido: 'vermelho', vence: 'laranja', ok: 'verde', sem: 'cinza' }

export default function MaquinaDetalhe() {
  const { id } = useParams()
  const dados = useStore()
  const usuario = useUsuario()!
  const [aba, setAba] = useState<'manutencao' | 'documentos' | 'uso' | 'dados'>('manutencao')
  const [aberto, setAberto] = useState<Aberto>(null)
  // Máquina de obra fora do alcance do usuário responde como se não existisse.
  const e = dados.equipamentos.find((x) => x.id === id && veObra(usuario, x.obraId))
  if (!e) return <Vazio icone={Tractor} titulo="Máquina não encontrada" />

  const hj = hoje()
  const r = resumoMaquina(dados, e, hj)
  const obra = dados.obras.find((o) => o.id === e.obraId)
  const consumo = consumoMedio(dados, e.id)
  const uso = usoNosRdos(dados, e.id)
  const horasMes = uso.filter((u) => u.rdo.data.startsWith(hj.slice(0, 7))).reduce((a, u) => a + u.f.horas, 0)
  const manut = dados.manutencoes.filter((m) => m.equipamentoId === e.id)
  const abertos = manut.filter((m) => !m.concluidaEm)
  const historico = manut.filter((m) => m.concluidaEm).sort((a, b) => b.concluidaEm!.localeCompare(a.concluidaEm!))
  const custoAno = historico.filter((m) => m.concluidaEm!.startsWith(hj.slice(0, 4))).reduce((a, m) => a + (m.custo ?? 0), 0)
  const leituras = dados.leituras.filter((l) => l.equipamentoId === e.id).sort((a, b) => b.data.localeCompare(a.data) || b.valor - a.valor)
  const operadores = dados.funcionarios.filter((f) => e.operadorIds.includes(f.id))
  const fechar = () => setAberto(null)

  return (
    <div>
      <Link to="/maquinas" className="inline-flex items-center gap-1 text-sm text-grafite-500 hover:text-grafite-900 mb-3">
        <ArrowLeft className="size-4" /> Máquinas
      </Link>

      <div className="flex flex-wrap items-start gap-4 mb-5">
        <IconeMaquina e={e} grande />
        <div className="min-w-64 flex-1">
          <h1 className="text-2xl font-bold tracking-tight text-grafite-950">{e.nome}</h1>
          <div className="text-sm text-grafite-500">
            {e.identificacao} · {obra?.nome} · {e.propriedade === 'proprio' ? 'própria' : `locada (${e.locacao?.locadora})`}
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {r.parada ? <Chip tom="vermelho">Parada em manutenção</Chip> : <Chip tom="verde">Disponível</Chip>}
            {!e.ativo && <Chip tom="cinza">Inativa</Chip>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Botao icone={Gauge} onClick={() => setAberto({ t: 'leitura' })}>
            Lançar leitura
          </Botao>
          <Botao icone={Wrench} onClick={() => setAberto({ t: 'chamado' })}>
            Abrir chamado
          </Botao>
          <Botao variante="primario" icone={Check} onClick={() => setAberto({ t: 'preventiva' })}>
            Registrar preventiva
          </Botao>
          {veTodasObras(usuario) && <Botao variante="fantasma" icone={Pencil} onClick={() => setAberto({ t: 'editar' })} aria-label="Editar máquina" />}
        </div>
      </div>

      <div className="space-y-2 mb-5">
        {abertos
          .filter((m) => m.parada)
          .map((m) => (
            <Aviso key={m.id} tom="vermelho" icone={Wrench}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  <b>Parada desde {fmtData(m.abertaEm)}:</b> {m.descricao}
                </span>
                <button className="font-semibold underline" onClick={() => setAberto({ t: 'concluir', m })}>
                  Concluir chamado
                </button>
              </div>
            </Aviso>
          ))}
        {r.vencidas > 0 && (
          <Aviso tom="vermelho" icone={CalendarClock}>
            {r.vencidas === 1 ? '1 manutenção preventiva vencida.' : `${r.vencidas} manutenções preventivas vencidas.`} Registre quando for feita para o contador recomeçar.
          </Aviso>
        )}
        {r.docsVencidos > 0 && (
          <Aviso tom="vermelho" icone={FileWarning}>
            {r.docs
              .filter((x) => x.status === 'vencido')
              .map((x) => `${x.doc.tipo} vencido em ${fmtData(x.doc.vencimento!)}`)
              .join(' · ')}
          </Aviso>
        )}
        {r.locacaoAcabando && e.locacao && (
          <Aviso icone={CalendarClock}>
            O contrato de locação com {e.locacao.locadora} termina em {fmtData(e.locacao.fim)} ({r.fimLocacao} dias). Renove ou programe a devolução.
          </Aviso>
        )}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <Kpi valor={r.leitura ? fmtLeitura(r.leitura.valor, e.medidor) : '—'} rotulo={nomeMedidor(e.medidor)} detalhe={r.leitura && `lido em ${fmtData(r.leitura.data)}`} tom="ouro" />
        <Kpi valor={consumo ? `${numero(consumo.litrosHora)} L/h` : '—'} rotulo="Consumo médio de diesel" detalhe={consumo && `${numero(consumo.litros)} L em ${numero(consumo.horas)} h de RDO`} />
        <Kpi valor={`${numero(horasMes)} h`} rotulo="Horas trabalhadas no mês" detalhe="Somadas dos RDOs" />
        <Kpi valor={dinheiro(custoAno)} rotulo={`Manutenção em ${hj.slice(0, 4)}`} detalhe={historico.length === 1 ? '1 serviço registrado' : `${historico.length} serviços registrados`} />
      </div>

      <Abas
        abas={[
          { id: 'manutencao', rotulo: 'Manutenção', contador: r.vencidas + r.proximas + abertos.length },
          { id: 'documentos', rotulo: 'Documentos', contador: r.docsVencidos + r.docsVencendo },
          { id: 'uso', rotulo: 'Uso nas obras' },
          { id: 'dados', rotulo: 'Dados' },
        ]}
        ativa={aba}
        onMudar={setAba}
      />

      {aba === 'manutencao' && (
        <div className="space-y-6">
          <section>
            <TituloSecao
              numero="01"
              acao={
                <Botao tamanho="sm" icone={Plus} onClick={() => setAberto({ t: 'plano' })}>
                  Novo plano
                </Botao>
              }
            >
              Planos preventivos
            </TituloSecao>
            <Cartao>
              {r.planos.length ? (
                <div className="divide-y divide-black/5">
                  {r.planos.map(({ plano: p, status, restante, pct, proxima }) => (
                    <div key={p.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">{p.nome}</div>
                          <div className="text-xs text-grafite-500">
                            A cada {fmtLeitura(p.intervalo, p.unidade)} · última em {fmtData(p.ultimaData)}
                            {p.unidade !== 'dias' && <> com {fmtLeitura(p.ultimaLeitura, p.unidade)}</>}
                            {proxima !== null && <> · próxima com {fmtLeitura(proxima, p.unidade)}</>}
                          </div>
                        </div>
                        <span className={cx('text-sm font-bold', status === 'vencida' ? 'text-red-700' : status === 'proxima' ? 'text-orange-700' : 'text-emerald-700')}>{textoRestante(restante, p.unidade)}</span>
                        <div className="flex gap-1">
                          <Botao tamanho="sm" variante={status === 'em_dia' ? 'secundario' : 'primario'} icone={Check} onClick={() => setAberto({ t: 'preventiva', planoId: p.id })}>
                            Feita
                          </Botao>
                          <Botao tamanho="sm" variante="fantasma" icone={Pencil} onClick={() => setAberto({ t: 'plano', p })} aria-label={`Editar ${p.nome}`} />
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-grafite-300/40 overflow-hidden mt-2">
                        <div className={cx('h-full rounded-full', COR_BARRA[status])} style={{ width: `${Math.min(100, pct * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Vazio icone={CalendarClock} titulo="Sem plano preventivo" texto="Cadastre os serviços do manual do fabricante: troca de óleo, filtros, revisões." />
              )}
            </Cartao>
          </section>

          {abertos.length > 0 && (
            <section>
              <TituloSecao numero="02">Chamados abertos</TituloSecao>
              <Cartao>
                <div className="divide-y divide-black/5">
                  {abertos.map((m) => (
                    <div key={m.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{m.descricao}</div>
                        <div className="text-xs text-grafite-500 mt-0.5">
                          Aberto em {fmtData(m.abertaEm)}
                          {m.leitura !== undefined && <> com {fmtLeitura(m.leitura, e.medidor)}</>}
                        </div>
                        {m.anexos.length > 0 && (
                          <div className="flex gap-2 mt-2">
                            {m.anexos.map((a) => (
                              <MiniaturaAnexo key={a.id} a={a} />
                            ))}
                          </div>
                        )}
                      </div>
                      {m.parada && <Chip tom="vermelho">Máquina parada</Chip>}
                      <Botao variante="sucesso" tamanho="sm" icone={Check} onClick={() => setAberto({ t: 'concluir', m })}>
                        Concluir
                      </Botao>
                    </div>
                  ))}
                </div>
              </Cartao>
            </section>
          )}

          <section>
            <TituloSecao numero={abertos.length ? '03' : '02'}>Histórico de manutenções</TituloSecao>
            <Cartao>
              {historico.length ? (
                <div className="divide-y divide-black/5">
                  {historico.map((m) => (
                    <div key={m.id} className="px-4 py-3 flex flex-wrap items-start gap-3">
                      <div className="w-20 shrink-0 text-sm font-semibold">{fmtData(m.concluidaEm!)}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Chip tom={m.tipo === 'preventiva' ? 'cinza' : 'laranja'}>{m.tipo === 'preventiva' ? 'Preventiva' : 'Corretiva'}</Chip>
                          <span className="font-medium">{m.descricao}</span>
                        </div>
                        {m.solucao && <div className="text-sm text-grafite-700 mt-1">Solução: {m.solucao}</div>}
                        <div className="text-xs text-grafite-500 mt-1">
                          {[m.responsavel, m.leitura !== undefined && fmtLeitura(m.leitura, e.medidor), m.anexos.length > 0 && `${m.anexos.length} anexo${m.anexos.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <div className="font-bold">{m.custo !== undefined ? dinheiro(m.custo) : '—'}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <Vazio icone={Wrench} titulo="Nenhuma manutenção registrada" />
              )}
            </Cartao>
          </section>
        </div>
      )}

      {aba === 'documentos' && (
        <section>
          <TituloSecao
            acao={
              <Botao tamanho="sm" icone={FilePlus2} onClick={() => setAberto({ t: 'doc' })}>
                Adicionar documento
              </Botao>
            }
          >
            Documentos da máquina
          </TituloSecao>
          <Cartao>
            {r.docs.length ? (
              <div className="divide-y divide-black/5">
                {r.docs
                  .slice()
                  .sort((a, b) => (a.doc.vencimento ?? '9999').localeCompare(b.doc.vencimento ?? '9999'))
                  .map(({ doc, status, dias }) => (
                    <button key={doc.id} onClick={() => setAberto({ t: 'doc', d: doc })} className="w-full px-4 py-3 flex flex-wrap items-center gap-3 text-left hover:bg-fundo/60">
                      <span className="grid place-items-center size-9 rounded-lg bg-fundo text-grafite-700 shrink-0">
                        <FileText className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{doc.tipo}</div>
                        <div className="text-xs text-grafite-500">{doc.descricao ?? doc.anexo?.nome ?? 'Sem descrição'}</div>
                      </div>
                      <Chip tom={CHIP_DOC[status]}>
                        {status === 'sem' ? 'Não vence' : status === 'vencido' ? `Vencido há ${-dias!} dias` : status === 'vence' ? `Vence em ${dias} dias` : `Válido até ${fmtData(doc.vencimento!)}`}
                      </Chip>
                    </button>
                  ))}
              </div>
            ) : (
              <Vazio icone={FileText} titulo="Nenhum documento" texto="CRLV, seguro, contrato de locação, nota fiscal, manual. Com vencimento, o sistema avisa antes." />
            )}
          </Cartao>
        </section>
      )}

      {aba === 'uso' && (
        <div className="space-y-6">
          <section>
            <TituloSecao>Dias nos RDOs</TituloSecao>
            <Cartao className="overflow-x-auto">
              {uso.length ? (
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-grafite-500 border-b border-black/10">
                      <th className="px-4 py-2.5 font-semibold">Data</th>
                      <th className="px-2 py-2.5 font-semibold">RDO</th>
                      <th className="px-2 py-2.5 font-semibold">Situação</th>
                      <th className="px-2 py-2.5 font-semibold text-right">Horas</th>
                      <th className="px-2 py-2.5 font-semibold text-right">{nomeMedidor(e.medidor)}</th>
                      <th className="px-2 py-2.5 font-semibold text-right">Diesel</th>
                      <th className="px-4 py-2.5 font-semibold text-right">L/h</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {uso.map(({ rdo, f }) => {
                      const lh = f.horas > 0 ? f.diesel / f.horas : 0
                      const fora = consumo && lh > 0 && Math.abs(lh - consumo.litrosHora) / consumo.litrosHora > 0.25
                      return (
                        <tr key={rdo.id}>
                          <td className="px-4 py-2 font-medium">{fmtData(rdo.data)}</td>
                          <td className="px-2 py-2">
                            <Link to={`/rdo/${rdo.id}`} className="text-ouro-700 font-semibold hover:underline">
                              {numeroRdo(rdo)}
                            </Link>
                          </td>
                          <td className={cx('px-2 py-2', f.status !== 'operando' && 'text-orange-700 font-semibold')}>{SITUACAO[f.status]}</td>
                          <td className="px-2 py-2 text-right">{numero(f.horas)} h</td>
                          <td className="px-2 py-2 text-right">{f.leituraFinal ? fmtLeitura(f.leituraFinal, e.medidor) : '—'}</td>
                          <td className="px-2 py-2 text-right">{numero(f.diesel)} L</td>
                          <td className={cx('px-4 py-2 text-right', fora && 'text-red-700 font-bold')} title={fora ? 'Mais de 25% fora da média desta máquina' : undefined}>
                            {lh ? numero(lh) : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ) : (
                <Vazio icone={Gauge} titulo="Ainda sem uso registrado em RDO" />
              )}
            </Cartao>
            {consumo && <p className="text-xs text-grafite-500 mt-2">Consumo em vermelho: mais de 25% acima ou abaixo da média desta máquina. Vale conferir desperdício, vazamento ou erro de lançamento.</p>}
          </section>
          <section>
            <TituloSecao>Leituras do {nomeMedidor(e.medidor).toLowerCase()}</TituloSecao>
            <Cartao>
              <div className="divide-y divide-black/5">
                {leituras.slice(0, 15).map((l) => (
                  <div key={l.id} className="px-4 py-2 flex justify-between text-sm">
                    <span>
                      {fmtData(l.data)} <span className="text-grafite-500">· {l.origem === 'rdo' ? 'RDO' : l.origem === 'manutencao' ? 'manutenção' : 'lançada à mão'}</span>
                    </span>
                    <span className="font-semibold">{fmtLeitura(l.valor, e.medidor)}</span>
                  </div>
                ))}
              </div>
            </Cartao>
          </section>
        </div>
      )}

      {aba === 'dados' && (
        <Cartao className="p-4">
          <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[
              ['Tipo', e.tipo],
              ['Identificação', e.identificacao],
              ['Ano', e.ano ?? '—'],
              ['Controle de uso', `${nomeMedidor(e.medidor)} (${e.medidor})`],
              ['Obra', obra?.nome ?? '—'],
              ['Propriedade', e.propriedade === 'proprio' ? 'Própria' : 'Locada'],
              ...(e.locacao
                ? [
                    ['Locadora', e.locacao.locadora],
                    ['Valor da locação', `${dinheiro(e.locacao.valor)} por ${e.locacao.periodo === 'mes' ? 'mês' : 'dia'}`],
                    ['Fim do contrato', fmtData(e.locacao.fim)],
                  ]
                : []),
              ['Operadores autorizados', operadores.map((o) => o.nome).join(', ') || 'Nenhum cadastrado'],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <dt className="text-grafite-500">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Cartao>
      )}

      {aberto?.t === 'leitura' && <ModalLeitura equipamento={e} onFechar={fechar} />}
      {aberto?.t === 'preventiva' && <ModalPreventiva equipamento={e} planoInicialId={aberto.planoId} onFechar={fechar} />}
      {aberto?.t === 'chamado' && <ModalChamado equipamento={e} onFechar={fechar} />}
      {aberto?.t === 'concluir' && <ModalConcluir manutencao={aberto.m} onFechar={fechar} />}
      {aberto?.t === 'plano' && <ModalPlano equipamento={e} plano={aberto.p} onFechar={fechar} />}
      {aberto?.t === 'doc' && <ModalDocumento equipamento={e} doc={aberto.d} onFechar={fechar} />}
      {aberto?.t === 'editar' && <FormMaquina inicial={e} onFechar={fechar} />}
    </div>
  )
}
