import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Banknote, ChevronRight, ClipboardCheck, Fuel, Inbox, PartyPopper, Tractor, Users } from 'lucide-react'
import { usePermissoes, useStore, useUsuario } from '../store/store'
import { podeAbrir } from '../lib/acesso'
import { numeroRdo, semanaEmFoco, statusSemana } from '../lib/calculos'
import { fmt, fmtCurta, fmtData, fmtSemana, hoje, inicioSemana } from '../lib/datas'
import { dinheiro, numero } from '../lib/formato'
import { temAlerta, textoRestante } from '../lib/maquinas'
import { avancoObras, dieselPorDia, gastosPorSemana, producaoDiaria, resumoEquipe, resumoFrota, resumoPagamentos, rotuloDia, semanasDoPeriodo, type FiltroObra } from '../lib/painel'
import { tarefasDoDia, type Categoria } from '../lib/tarefas'
import { Abas, Barra, Botao, Cartao, COR, cx, IconeTile, Selecao } from '../components/ui'
import { BarraSegmentada, fmtCompacto, GraficoColunas, GraficoLinhas, SERIE, Sparkline } from '../components/graficos'
import { SeloSemana } from '../components/status'

function CabecalhoCartao({ titulo, subtitulo, acao }: { titulo: string; subtitulo?: string; acao?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold tracking-[-0.012em] leading-snug">{titulo}</h2>
        {subtitulo && <p className="text-[13px] text-grafite-500 mt-0.5">{subtitulo}</p>}
      </div>
      {acao}
    </div>
  )
}

/** O usuário logado pode abrir este endereço? Atalhos para telas fechadas ao perfil dele não aparecem como link. */
function useAbre() {
  const u = useUsuario()
  const tabela = useStore((s) => s.permissoes)
  return (para: string) => podeAbrir(u, tabela, para)
}

/** Link que vira só um bloco quando a tela de destino está fechada para o perfil. */
function Atalho({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const abre = useAbre()
  return abre(to) ? (
    <Link to={to} className={className}>
      {children}
    </Link>
  ) : (
    <div className={cx(className, 'pointer-events-none')}>{children}</div>
  )
}

const VerTudo = ({ para, children = 'Ver tudo' }: { para: string; children?: ReactNode }) =>
  useAbre()(para) && (
  <Link to={para} className="shrink-0 inline-flex items-center gap-0.5 text-[13px] font-medium text-ouro-700 hover:underline">
    {children}
    <ChevronRight className="size-3.5" />
  </Link>
)

/** Bloco clicável com resposta ao toque. */
function Bloco({ para, children, className }: { para: string; children: ReactNode; className?: string }) {
  return (
    <Atalho
      to={para}
      className={cx(
        'block bg-white rounded-[20px] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_4px_14px_rgba(0,0,0,0.035)] transition-[transform,box-shadow] duration-150 ease-out active:scale-[0.98] hover:shadow-[0_2px_4px_rgba(0,0,0,0.04),0_10px_28px_rgba(0,0,0,0.07)] anima-entrada',
        className,
      )}
    >
      {children}
    </Atalho>
  )
}

const VazioCurto = ({ children }: { children: ReactNode }) => <p className="text-[14px] text-grafite-500 py-6 text-center">{children}</p>

export default function Resumo() {
  const dados = useStore()
  const navigate = useNavigate()
  const hj = hoje()
  const s0 = inicioSemana(hj, dados.config)
  const [obra, setObra] = useState<FiltroObra>('todas')
  const [periodo, setPeriodo] = useState<'1' | '4' | '7'>('4')
  const [categoria, setCategoria] = useState<'todas' | Categoria>('todas')

  const semanas = semanasDoPeriodo(dados, Number(periodo))
  const desde = semanas[0]
  const pag = resumoPagamentos(dados, obra)
  const gastos = gastosPorSemana(dados, semanas, obra)
  const prod = producaoDiaria(dados, obra, desde)
  const diesel = dieselPorDia(dados, obra, desde)
  const equipe = resumoEquipe(dados, obra)
  const frota = resumoFrota(dados, obra)
  const avanco = avancoObras(dados, obra)
  const abre = useAbre()
  const pode = usePermissoes()
  const tarefas = tarefasDoDia(dados, hj).filter((t) => (obra === 'todas' || !t.obraIds.length || t.obraIds.includes(obra)) && abre(t.para))
  const tarefasVisiveis = tarefas.filter((t) => categoria === 'todas' || t.categoria === categoria)
  const conta = (c: Categoria) => tarefas.filter((t) => t.categoria === c).length

  const obraSel = dados.obras.find((o) => o.id === obra)
  const contratada = obraSel?.modalidade === 'contratada'
  const ehDiaPagamento = pag.diaPagamento === hj
  const hora = new Date().getHours()
  const saudacao = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'
  const dataLonga = fmt(hj, "EEEE, d 'de' MMMM")

  const presentesHoje = equipe.reduce((a, e) => a + (e.hoje.apontado ? e.hoje.total : 0), 0)
  const totalEquipe = equipe.reduce((a, e) => a + e.total, 0)
  const chamadaFeita = equipe.length > 0 && equipe.every((e) => e.hoje.apontado)
  const presentesOntem = equipe.reduce((a, e) => a + e.ontem.total, 0)
  const litros = diesel.reduce((a, x) => a + x.litros, 0)
  const disponiveis = frota.total - frota.paradas
  const alertasFrota = frota.lista.filter((x) => temAlerta(x.r)).slice(0, 3)
  const totalGasto = gastos.reduce((a, g) => a + g.construtoras + g.diarias + g.manutencao, 0)

  return (
    <div>
      {/* Título grande */}
      <div className="mb-5">
        <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-grafite-500 first-letter:uppercase">{dataLonga}</p>
        <h1 className="text-[30px] sm:text-[34px] font-bold tracking-[-0.024em] leading-[1.08] mt-1">{saudacao}</h1>
        {ehDiaPagamento && (
          <span className="inline-flex items-center gap-1.5 mt-2.5 rounded-full bg-ouro-100 text-ouro-700 text-[13px] font-semibold px-3 py-1">
            <span className="size-1.5 rounded-full bg-ouro-500" /> Hoje é dia de pagamento
          </span>
        )}
      </div>

      {/* Filtros: uma linha acima de tudo o que eles afetam */}
      <div className="flex flex-wrap items-center gap-2.5 mb-5">
        <label className="sr-only" htmlFor="filtro-obra">
          Obra
        </label>
        <Selecao id="filtro-obra" value={obra} onChange={(e) => setObra(e.target.value)} className="w-auto h-[38px] rounded-full border-0 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] pl-4 text-[14px] font-medium">
          <option value="todas">Todas as obras</option>
          {dados.obras
            .filter((o) => !o.encerrada)
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome}
              </option>
            ))}
          {dados.obras.some((o) => o.encerrada) && (
            <optgroup label="Encerradas">
              {dados.obras
                .filter((o) => o.encerrada)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nome}
                  </option>
                ))}
            </optgroup>
          )}
        </Selecao>
        <Abas
          className="!mb-0 !mx-0 !px-0"
          abas={[
            { id: '1', rotulo: 'Esta semana' },
            { id: '4', rotulo: '4 semanas' },
            { id: '7', rotulo: '7 semanas' },
          ]}
          ativa={periodo}
          onMudar={setPeriodo}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
        {/* Número principal */}
        <Cartao className="p-5 sm:p-6 md:col-span-2 xl:col-span-5 flex flex-col anima-entrada">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-grafite-700">
            <IconeTile icone={Banknote} cor="grafite" tamanho="sm" />
            {ehDiaPagamento ? 'A pagar hoje' : `A pagar na sexta, ${fmtCurta(pag.diaPagamento)}`}
          </div>
          <div className="text-[46px] sm:text-[56px] font-semibold tracking-[-0.035em] leading-none mt-5 text-grafite-900">{dinheiro(pag.total)}</div>
          <p className="text-[13px] text-grafite-500 mt-2.5">Construtoras (aprovado, já com retenção) e diárias da semana {fmtSemana(s0)}.</p>
          <BarraSegmentada
            className="mt-5"
            partes={[
              { nome: 'Construtoras', valor: pag.construtoras, cor: SERIE.s1 },
              { nome: 'Diárias', valor: pag.diarias, cor: SERIE.s2 },
            ]}
          />
          <div className="grid grid-cols-2 gap-3 mt-3">
            {[
              ['Construtoras', pag.construtoras, SERIE.s1],
              ['Diárias', pag.diarias, SERIE.s2],
            ].map(([n, v, c]) => (
              <div key={n as string}>
                <div className="flex items-center gap-1.5 text-[12px] text-grafite-500">
                  <span className="size-2.5 rounded-[3px]" style={{ background: c as string }} />
                  {n}
                </div>
                <div className="text-[17px] font-semibold mt-0.5">{dinheiro(v as number)}</div>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-5 flex flex-wrap gap-2">
            {abre('/construtoras') && (
              <Botao variante="primario" onClick={() => navigate('/construtoras')}>
                {pode.has('pagar') ? 'Pagar construtoras' : 'Ver construtoras'}
              </Botao>
            )}
            {abre('/apuracao') && <Botao onClick={() => navigate('/apuracao')}>Ver diárias</Botao>}
          </div>
        </Cartao>

        {/* Indicadores */}
        <div className="md:col-span-2 xl:col-span-7 grid grid-cols-2 gap-4">
          <Bloco para="/construtoras">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-grafite-700">
              <IconeTile icone={Inbox} cor="grafite" tamanho="sm" /> Aguardando você
            </div>
            <div className="text-[22px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-none mt-4">{dinheiro(pag.emAnalise)}</div>
            <div className="text-[13px] text-grafite-500 mt-2">{pag.qtdAnalise ? `${pag.qtdAnalise} lançamento${pag.qtdAnalise > 1 ? 's' : ''} para aprovar` : 'Nada para aprovar'}</div>
          </Bloco>
          <Bloco para="/apontamento">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-grafite-700">
              <IconeTile icone={Users} cor="grafite" tamanho="sm" /> Equipe hoje
            </div>
            {contratada || !equipe.length ? (
              <div className="text-[15px] text-grafite-500 mt-4">Obra executada por construtora</div>
            ) : (
              <>
                <div className="text-[22px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-none mt-4">
                  {chamadaFeita ? presentesHoje : '—'}
                  <span className="text-[17px] text-grafite-500 font-medium"> / {totalEquipe}</span>
                </div>
                <div className={cx('text-[13px] mt-2', chamadaFeita ? 'text-grafite-500' : 'text-orange-700 font-medium')}>
                  {chamadaFeita ? 'presentes nas obras' : `Chamada pendente · ontem ${presentesOntem}`}
                </div>
              </>
            )}
          </Bloco>
          <Bloco para="/maquinas">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-grafite-700">
              <IconeTile icone={Tractor} cor="grafite" tamanho="sm" /> Frota disponível
            </div>
            {frota.total ? (
              <>
                <div className="text-[22px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-none mt-4">
                  {disponiveis}
                  <span className="text-[17px] text-grafite-500 font-medium"> / {frota.total}</span>
                </div>
                <div className={cx('text-[13px] mt-2', frota.paradas || frota.vencidas ? 'text-red-700 font-medium' : 'text-grafite-500')}>
                  {frota.paradas || frota.vencidas
                    ? `${frota.paradas} parada${frota.paradas === 1 ? '' : 's'} · ${frota.vencidas} preventiva${frota.vencidas === 1 ? ' vencida' : 's vencidas'}`
                    : 'Tudo operando'}
                </div>
              </>
            ) : (
              <div className="text-[15px] text-grafite-500 mt-4">Sem máquinas nesta obra</div>
            )}
          </Bloco>
          <Bloco para="/rdo">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-grafite-700">
              <IconeTile icone={Fuel} cor="grafite" tamanho="sm" /> Diesel no período
            </div>
            <div className="flex items-end justify-between gap-2 mt-4">
              <div className="text-[22px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-none">
                {numero(litros)}
                <span className="text-[17px] text-grafite-500 font-medium"> L</span>
              </div>
              <Sparkline valores={diesel.slice(-12).map((x) => x.litros)} />
            </div>
            <div className="text-[13px] text-grafite-500 mt-2">{diesel.length ? `média de ${numero(litros / diesel.length)} L por dia de RDO` : 'Sem RDO no período'}</div>
          </Bloco>
        </div>

        {/* Gastos por semana */}
        <Cartao className="p-5 sm:p-6 md:col-span-2 xl:col-span-8 anima-entrada">
          <CabecalhoCartao
            titulo="Gastos por semana"
            subtitulo={`Construtoras (aprovado e pago), diárias e manutenção · ${dinheiro(totalGasto)} no período`}
          />
          {semanas.length === 1 ? (
            <div className="grid grid-cols-3 gap-3">
              {[
                ['Construtoras', gastos[0].construtoras, SERIE.s1],
                ['Diárias', gastos[0].diarias, SERIE.s2],
                ['Manutenção', gastos[0].manutencao, SERIE.s3],
              ].map(([n, v, c]) => (
                <div key={n as string} className="rounded-[16px] bg-fundo p-4">
                  <div className="flex items-center gap-1.5 text-[12px] text-grafite-500">
                    <span className="size-2.5 rounded-[3px]" style={{ background: c as string }} />
                    {n}
                  </div>
                  <div className="text-[20px] font-semibold mt-1 tracking-[-0.02em]">{dinheiro(v as number)}</div>
                </div>
              ))}
            </div>
          ) : (
            <GraficoColunas
              descricao="Gastos por semana: construtoras, diárias e manutenção"
              dados={gastos.map((g) => ({
                rotulo: fmtCurta(g.semana),
                titulo: `Semana ${fmtSemana(g.semana)}${g.semana === s0 ? ' (atual)' : ''}`,
                valores: { c: g.construtoras, d: g.diarias, m: g.manutencao },
                destaque: g.semana === s0,
              }))}
              series={[
                { id: 'c', nome: 'Construtoras', cor: SERIE.s1 },
                { id: 'd', nome: 'Diárias', cor: SERIE.s2 },
                { id: 'm', nome: 'Manutenção', cor: SERIE.s3 },
              ]}
              formatar={dinheiro}
              formatarEixo={(v) => (v ? `R$ ${fmtCompacto(v)}` : '0')}
              cabecalhoTabela="Semana"
              altura={250}
            />
          )}
        </Cartao>

        {/* Para fazer hoje */}
        <Cartao className="p-5 sm:p-6 md:col-span-2 xl:col-span-4 flex flex-col anima-entrada xl:max-h-[436px]">
          <CabecalhoCartao titulo="Para fazer hoje" subtitulo={tarefas.length ? `${tarefas.length} ${tarefas.length === 1 ? 'item' : 'itens'}` : undefined} />
          <div className="flex flex-wrap gap-1.5 mb-3">
            {(
              [
                ['todas', 'Tudo', tarefas.length],
                ['pagamentos', 'Pagamentos', conta('pagamentos')],
                ['canteiro', 'Canteiro', conta('canteiro')],
                ['maquinas', 'Máquinas', conta('maquinas')],
              ] as const
            ).map(([id, rotulo, n]) => (
              <button
                key={id}
                onClick={() => setCategoria(id)}
                aria-pressed={categoria === id}
                className={cx(
                  'h-8 px-3 rounded-full text-[13px] font-medium transition-[background-color,transform] duration-150 active:scale-[0.96]',
                  categoria === id ? 'bg-grafite-900 text-white' : 'bg-preenchimento text-grafite-800 hover:bg-[rgba(118,118,128,0.18)]',
                )}
              >
                {rotulo}
                {n > 0 && <span className={cx('ml-1', categoria === id ? 'text-white/70' : 'text-grafite-500')}>{n}</span>}
              </button>
            ))}
          </div>
          <div className="-mx-2 overflow-y-auto flex-1">
            {tarefasVisiveis.length ? (
              tarefasVisiveis.map((t, i) => (
                <Atalho key={i} to={t.para} className="flex items-center gap-3 px-2 py-2.5 rounded-[12px] hover:bg-fundo active:bg-fundo transition-colors">
                  <IconeTile icone={t.icone} cor={t.cor} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-medium leading-snug">{t.texto}</div>
                    {t.detalhe && <div className="text-[12px] text-grafite-500 truncate">{t.detalhe}</div>}
                  </div>
                  <ChevronRight className="size-4 text-grafite-300 shrink-0" />
                </Atalho>
              ))
            ) : (
              <div className="text-center py-8">
                <PartyPopper className="size-8 mx-auto text-grafite-300" strokeWidth={1.6} />
                <p className="text-[14px] text-grafite-500 mt-2">Tudo em dia por aqui.</p>
              </div>
            )}
          </div>
        </Cartao>

        {/* Produção */}
        <Cartao className="p-5 sm:p-6 md:col-span-2 xl:col-span-7 anima-entrada">
          <CabecalhoCartao titulo="Produção diária" subtitulo="Volume medido nos RDOs (m³ por dia)" acao={<VerTudo para="/rdo">RDOs</VerTudo>} />
          {prod.pontos.length > 1 ? (
            <GraficoLinhas
              descricao="Produção diária em metros cúbicos"
              dados={prod.pontos.map((p) => ({ rotulo: fmtCurta(p.data), titulo: rotuloDia(p.data), valores: p.valores }))}
              series={prod.nomes.map((n, i) => ({ id: n, nome: n, cor: [SERIE.s1, SERIE.s2, SERIE.s3, SERIE.s4][i] }))}
              formatar={(v) => `${numero(v)} m³`}
              cabecalhoTabela="Dia"
              altura={230}
            />
          ) : (
            <VazioCurto>{contratada ? 'Obra executada por construtora: a produção não passa pelo RDO da AL.' : 'Sem RDOs com produção em m³ no período.'}</VazioCurto>
          )}
        </Cartao>

        {/* Avanço */}
        <Cartao className="p-5 sm:p-6 md:col-span-2 xl:col-span-5 anima-entrada">
          <CabecalhoCartao titulo="Avanço das obras" subtitulo="Executado sobre o previsto, por frente" acao={<VerTudo para="/obras" />} />
          {avanco.length ? (
            <div className="space-y-5">
              {avanco.map(({ obra: o, frentes }) => (
                <div key={o.id}>
                  <div className="text-[14px] font-semibold">{o.nome}</div>
                  <div className="text-[12px] text-grafite-500 mb-2">{o.tipoObra}</div>
                  <div className="space-y-2.5">
                    {frentes.map((f) => (
                      <div key={f.frente}>
                        <div className="flex justify-between text-[13px] mb-1">
                          <span className="text-grafite-700">{f.frente}</span>
                          <span className="font-semibold">{Math.round(f.pct * 100)}%</span>
                        </div>
                        <Barra pct={f.pct} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <VazioCurto>Obra executada por construtora.</VazioCurto>
          )}
        </Cartao>

        {/* Frota */}
        <Cartao className="p-5 sm:p-6 xl:col-span-5 anima-entrada">
          <CabecalhoCartao titulo="Frota" subtitulo={frota.total ? `${frota.total} máquinas ativas` : undefined} acao={<VerTudo para="/maquinas" />} />
          {frota.total ? (
            <>
              <div className="grid grid-cols-4 gap-2 mb-5">
                {[
                  ['Operando', disponiveis, COR.verde],
                  ['Paradas', frota.paradas, COR.vermelho],
                  ['Preventiva vencida', frota.vencidas, COR.laranja],
                  ['Docs a renovar', frota.docs, COR.ouro],
                ].map(([r, v, c]) => (
                  <Atalho key={r as string} to="/maquinas" className="rounded-[14px] bg-fundo px-2.5 py-2.5 active:scale-[0.97] transition-transform">
                    <div className="text-[22px] font-semibold leading-none">{v}</div>
                    <div className="flex items-center gap-1 text-[11px] text-grafite-500 mt-1.5 leading-tight">
                      <span className="size-1.5 rounded-full shrink-0" style={{ background: c as string }} />
                      {r}
                    </div>
                  </Atalho>
                ))}
              </div>
              {diesel.length > 1 && (
                <div className="mb-4">
                  <div className="text-[13px] font-semibold text-grafite-700 mb-1">Diesel por dia</div>
                  <GraficoColunas
                    descricao="Diesel abastecido por dia, em litros"
                    dados={diesel.map((x) => ({ rotulo: fmtCurta(x.data), titulo: rotuloDia(x.data), valores: { l: x.litros } }))}
                    series={[{ id: 'l', nome: 'Diesel', cor: SERIE.s4 }]}
                    formatar={(v) => `${numero(v)} L`}
                    cabecalhoTabela="Dia"
                    altura={150}
                  />
                </div>
              )}
              {alertasFrota.length > 0 && (
                <div className="-mx-2">
                  {alertasFrota.map(({ e, r }) => (
                    <Atalho key={e.id} to={`/maquinas/${e.id}`} className="flex items-center gap-3 px-2 py-2 rounded-[12px] hover:bg-fundo">
                      <span className={cx('size-2 rounded-full shrink-0', r.parada || r.vencidas || r.docsVencidos ? 'bg-red-600' : 'bg-orange-500')} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-medium truncate">
                          {e.nome} <span className="text-grafite-500 font-normal">· {e.identificacao}</span>
                        </div>
                        <div className="text-[12px] text-grafite-500 truncate">
                          {r.parada ? `Parada: ${r.chamado?.descricao}` : r.pior && r.pior.status !== 'em_dia' ? `${r.pior.plano.nome}: ${textoRestante(r.pior.restante, r.pior.plano.unidade)}` : r.locacaoAcabando ? `Locação acaba em ${r.fimLocacao} dias` : 'Documento a renovar'}
                        </div>
                      </div>
                      <ChevronRight className="size-4 text-grafite-300" />
                    </Atalho>
                  ))}
                </div>
              )}
            </>
          ) : (
            <VazioCurto>Sem máquinas da AL nesta obra.</VazioCurto>
          )}
        </Cartao>

        {/* Construtoras */}
        <Cartao className="p-5 sm:p-6 xl:col-span-4 anima-entrada">
          <CabecalhoCartao titulo="Construtoras" subtitulo="Contrato executado e o que está pendente" acao={<VerTudo para="/construtoras" />} />
          {pag.contratos.length ? (
            <div className="space-y-4">
              {pag.contratos.map(({ c, t }) => {
                const construtora = dados.construtoras.find((x) => x.id === c.construtoraId)!
                const foco = semanaEmFoco(dados, c.id)
                return (
                  <Atalho key={c.id} to={`/construtoras/${c.id}`} className="block -mx-2 px-2 py-2 rounded-[14px] hover:bg-fundo transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold truncate">{construtora.nome}</span>
                      <SeloSemana status={statusSemana(dados, c.id, foco)} />
                    </div>
                    <Barra pct={t.contratado ? t.executado / t.contratado : 0} className="mt-2.5" cor={SERIE.s1} />
                    <div className="flex justify-between text-[12px] text-grafite-500 mt-1.5">
                      <span>
                        {Math.round((t.executado / t.contratado) * 100)}% de {fmtCompacto(t.contratado)}
                      </span>
                      <span>
                        análise {fmtCompacto(t.emAnalise)} · a pagar {fmtCompacto(t.aPagarLiquido)}
                      </span>
                    </div>
                  </Atalho>
                )
              })}
            </div>
          ) : (
            <VazioCurto>Nenhum contrato com construtora nesta obra.</VazioCurto>
          )}
        </Cartao>

        {/* Equipe */}
        <Cartao className="p-5 sm:p-6 md:col-span-2 xl:col-span-3 anima-entrada">
          <CabecalhoCartao titulo="Equipe" subtitulo="Presença por obra" acao={<VerTudo para="/equipe" />} />
          {equipe.length ? (
            <div className="space-y-4">
              {equipe.map((e) => {
                const presentes = e.hoje.apontado ? e.hoje.total : e.ontem.total
                return (
                  <div key={e.obra.id}>
                    <div className="text-[14px] font-semibold truncate">{e.obra.nome}</div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-[22px] font-semibold tracking-[-0.02em]">{presentes}</span>
                      <span className="text-[13px] text-grafite-500">
                        de {e.total} {e.hoje.apontado ? 'hoje' : `em ${fmtData(e.dataOntem).slice(0, 5)}`}
                      </span>
                    </div>
                    <Barra pct={e.total ? presentes / e.total : 0} className="mt-1.5" cor={COR.indigo} />
                    <div className="text-[12px] text-grafite-500 mt-1.5">
                      {e.clt} CLT · {e.diaristas} diaristas
                    </div>
                  </div>
                )
              })}
              {!chamadaFeita && abre('/apontamento') && (
                <Botao variante="secundario" icone={ClipboardCheck} className="w-full" onClick={() => navigate('/apontamento')}>
                  Fazer a chamada de hoje
                </Botao>
              )}
            </div>
          ) : (
            <VazioCurto>Obra executada por construtora.</VazioCurto>
          )}
        </Cartao>
      </div>

      {/* Último RDO, como atalho */}
      {(() => {
        const ultimo = [...dados.rdos].filter((r) => obra === 'todas' || r.obraId === obra).sort((a, b) => b.data.localeCompare(a.data))[0]
        if (!ultimo) return null
        const o = dados.obras.find((x) => x.id === ultimo.obraId)
        return (
          <Atalho to={`/rdo/${ultimo.id}`} className="mt-4 flex items-center gap-3 rounded-[20px] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_4px_14px_rgba(0,0,0,0.035)] active:scale-[0.99] transition-transform">
            <IconeTile icone={ClipboardCheck} cor="grafite" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold">Último RDO: nº {numeroRdo(ultimo)}</div>
              <div className="text-[12px] text-grafite-500 truncate">
                {o?.nome} · {fmtData(ultimo.data)} · {ultimo.responsavel}
              </div>
            </div>
            <ChevronRight className="size-4 text-grafite-300" />
          </Atalho>
        )
      })()}
    </div>
  )
}
