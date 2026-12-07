// Gráficos em SVG puro, seguindo a skill de visualização:
// marcas finas (colunas <= 24px, ponta arredondada de 4px), 2px de superfície entre partes,
// linhas de 2px, grade em linha fina, dica com todas as séries, legenda e visão em tabela.
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cx } from './ui'

/**
 * Tons da logo, no padrão "destaque" da skill dataviz: dourado para o item principal, grafite e cinza para o resto.
 * O validador reprova os cinzas como paleta categórica (leem como cinza, de propósito), mas a separação passa:
 * ΔE 24,6 entre vizinhos, inclusive para daltonismo, porque as três cores diferem em claridade.
 * O dourado tem contraste 2:1 com o branco, então todo gráfico tem legenda, dica e "Ver tabela".
 */
export const SERIE = { s1: '#f2aa00', s2: '#48484a', s3: '#8e8e93', s4: '#f2aa00' } as const
const TINTA = { primaria: '#1d1d1f', secundaria: '#6e6e73', grade: '#ececee', base: '#c7c7cc' }

export interface Serie {
  id: string
  nome: string
  cor: string
}
export interface Ponto {
  rotulo: string
  titulo?: string
  valores: Record<string, number>
  destaque?: boolean
}

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
export const fmtCompacto = (v: number) => compacto.format(v)

function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setW(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

function passoBonito(bruto: number) {
  const mag = 10 ** Math.floor(Math.log10(bruto))
  const n = bruto / mag
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag
}
function escala(max: number, partes = 4) {
  if (!(max > 0)) return { topo: 1, marcas: [0] }
  const passo = passoBonito(max / partes)
  const topo = Math.ceil(max / passo) * passo
  const marcas: number[] = []
  for (let v = 0; v <= topo + passo / 2; v += passo) marcas.push(v)
  return { topo, marcas }
}

/** Espaço à esquerda para o rótulo mais largo do eixo (estimativa de 6,6px por caractere a 11px). */
const margemEixo = (marcas: number[], formatar: (v: number) => string) => Math.max(30, Math.max(...marcas.map((v) => formatar(v).length)) * 6.6 + 14)

/** Retângulo com ponta superior arredondada e base reta. */
function coluna(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0.5) return ''
  const rr = Math.min(r, h, w / 2)
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
}

function Legenda({ series, ocultas, alternar, forma, tabela, setTabela }: { series: Serie[]; ocultas: Set<string>; alternar: (id: string) => void; forma: 'retangulo' | 'linha'; tabela: boolean; setTabela: (v: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-3 min-h-6">
      {series.length > 1 &&
        series.map((s) => {
          const oculta = ocultas.has(s.id)
          return (
            <button key={s.id} type="button" aria-pressed={!oculta} onClick={() => alternar(s.id)} className="inline-flex items-center gap-1.5 text-[13px] text-grafite-700 active:scale-[0.97] transition-transform" title={oculta ? `Mostrar ${s.nome}` : `Ocultar ${s.nome}`}>
              <span className={forma === 'linha' ? 'h-[2px] w-3.5 rounded-full' : 'size-2.5 rounded-[3px]'} style={{ background: oculta ? '#d2d2d7' : s.cor }} />
              <span className={cx(oculta && 'text-grafite-500 line-through')}>{s.nome}</span>
            </button>
          )
        })}
      <button type="button" onClick={() => setTabela(!tabela)} className="ml-auto text-[13px] font-medium text-ouro-700 hover:underline">
        {tabela ? 'Ver gráfico' : 'Ver tabela'}
      </button>
    </div>
  )
}

function Dica({ x, largura, titulo, linhas, total }: { x: number; largura: number; titulo: string; linhas: { cor: string; nome: string; valor: string }[]; total?: string }) {
  const w = 196
  const left = Math.max(0, Math.min(largura - w, x - w / 2))
  return (
    <div role="tooltip" className="pointer-events-none absolute top-0 z-10 rounded-[12px] bg-white/95 backdrop-blur-md px-3 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.14)] ring-1 ring-black/5 text-[12px]" style={{ left, width: w }}>
      <div className="font-semibold text-grafite-900 mb-1">{titulo}</div>
      {linhas.map((l) => (
        <div key={l.nome} className="flex items-center gap-2 py-[3px]">
          <span className="h-[2px] w-2.5 rounded-full shrink-0" style={{ background: l.cor }} />
          <span className="font-semibold text-grafite-900 tabular">{l.valor}</span>
          <span className="text-grafite-500 truncate">{l.nome}</span>
        </div>
      ))}
      {total && (
        <div className="flex justify-between gap-2 border-t border-separador mt-1.5 pt-1.5">
          <span className="text-grafite-500">Total</span>
          <span className="font-semibold text-grafite-900 tabular">{total}</span>
        </div>
      )}
    </div>
  )
}

function Tabela({ dados, series, formatar, comTotal, cabecalho }: { dados: Ponto[]; series: Serie[]; formatar: (v: number) => string; comTotal: boolean; cabecalho: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-grafite-500">
            <th className="py-2 pr-3 font-medium">{cabecalho}</th>
            {series.map((s) => (
              <th key={s.id} className="py-2 px-2 font-medium text-right whitespace-nowrap">
                {s.nome}
              </th>
            ))}
            {comTotal && <th className="py-2 pl-2 font-medium text-right">Total</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-separador">
          {dados.map((p, i) => (
            <tr key={i} className={cx(p.destaque && 'font-semibold')}>
              <td className="py-2 pr-3 whitespace-nowrap">{p.titulo ?? p.rotulo}</td>
              {series.map((s) => (
                <td key={s.id} className="py-2 px-2 text-right whitespace-nowrap">
                  {formatar(p.valores[s.id] ?? 0)}
                </td>
              ))}
              {comTotal && <td className="py-2 pl-2 text-right whitespace-nowrap">{formatar(series.reduce((a, s) => a + (p.valores[s.id] ?? 0), 0))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function useOcultas() {
  const [ocultas, set] = useState<Set<string>>(new Set())
  const alternar = (id: string) =>
    set((o) => {
      const n = new Set(o)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  return [ocultas, alternar] as const
}

// ---------- Colunas (empilhadas quando há mais de uma série) ----------

export function GraficoColunas({
  dados,
  series,
  altura = 220,
  formatar,
  formatarEixo = fmtCompacto,
  cabecalhoTabela = 'Período',
  onSelecionar,
  descricao,
}: {
  dados: Ponto[]
  series: Serie[]
  altura?: number
  formatar: (v: number) => string
  formatarEixo?: (v: number) => string
  cabecalhoTabela?: string
  onSelecionar?: (i: number) => void
  descricao: string
}) {
  const [ref, w] = useLargura<HTMLDivElement>()
  const [ocultas, alternar] = useOcultas()
  const [tabela, setTabela] = useState(false)
  const [foco, setFoco] = useState<number | null>(null)
  const visiveis = series.filter((s) => !ocultas.has(s.id))
  const totais = dados.map((p) => visiveis.reduce((a, s) => a + (p.valores[s.id] ?? 0), 0))
  const { topo, marcas } = escala(Math.max(0, ...totais))
  const m = { e: margemEixo(marcas, formatarEixo), d: 6, t: 8, b: 26 }
  const pw = Math.max(0, w - m.e - m.d)
  const ph = altura - m.t - m.b
  const banda = dados.length ? pw / dados.length : 0
  const larg = Math.min(24, banda * 0.58)
  const y = (v: number) => m.t + ph - (v / topo) * ph
  const passoRotulo = Math.max(1, Math.ceil(dados.length / Math.max(1, Math.floor(pw / 52))))

  return (
    <div>
      <Legenda series={series} ocultas={ocultas} alternar={alternar} forma="retangulo" tabela={tabela} setTabela={setTabela} />
      {tabela ? (
        <Tabela dados={dados} series={series} formatar={formatar} comTotal={series.length > 1} cabecalho={cabecalhoTabela} />
      ) : (
        <div ref={ref} className="relative" style={{ height: altura }}>
          {w > 0 && (
            <svg width={w} height={altura} role="img" aria-label={descricao}>
              {marcas.map((t) => (
                <g key={t}>
                  <line x1={m.e} x2={w - m.d} y1={y(t)} y2={y(t)} stroke={t === 0 ? TINTA.base : TINTA.grade} strokeWidth={1} shapeRendering="crispEdges" />
                  <text x={m.e - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={TINTA.secundaria} style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatarEixo(t)}
                  </text>
                </g>
              ))}
              {dados.map((p, i) => {
                const centro = m.e + banda * i + banda / 2
                const partes = visiveis.map((s) => ({ s, v: p.valores[s.id] ?? 0 })).filter((x) => x.v > 0)
                let acum = 0
                return (
                  <g key={i} style={{ opacity: foco !== null && foco !== i ? 0.4 : 1, transition: 'opacity 150ms ease-out' }}>
                    {partes.map((x, k) => {
                      const base = y(acum)
                      acum += x.v
                      const alto = y(acum)
                      const folga = k > 0 ? 2 : 0
                      return <path key={x.s.id} d={coluna(centro - larg / 2, alto, larg, base - alto - folga, k === partes.length - 1 ? 4 : 0)} fill={x.s.cor} />
                    })}
                  </g>
                )
              })}
              {dados.map((p, i) =>
                i % passoRotulo === 0 || p.destaque ? (
                  <text key={i} x={m.e + banda * i + banda / 2} y={altura - 8} textAnchor="middle" fontSize={11} fill={p.destaque ? TINTA.primaria : TINTA.secundaria} fontWeight={p.destaque ? 600 : 400}>
                    {p.rotulo}
                  </text>
                ) : null,
              )}
              {dados.map((p, i) => (
                <rect
                  key={i}
                  x={m.e + banda * i}
                  y={m.t}
                  width={banda}
                  height={ph}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${p.titulo ?? p.rotulo}: ${formatar(totais[i])}`}
                  onPointerEnter={() => setFoco(i)}
                  onPointerLeave={() => setFoco(null)}
                  onFocus={() => setFoco(i)}
                  onBlur={() => setFoco(null)}
                  onClick={() => onSelecionar?.(i)}
                  style={{ outline: 'none', cursor: onSelecionar ? 'pointer' : 'default' }}
                />
              ))}
            </svg>
          )}
          {foco !== null && dados[foco] && (
            <Dica
              x={m.e + banda * foco + banda / 2}
              largura={w}
              titulo={dados[foco].titulo ?? dados[foco].rotulo}
              linhas={visiveis.map((s) => ({ cor: s.cor, nome: s.nome, valor: formatar(dados[foco].valores[s.id] ?? 0) }))}
              total={visiveis.length > 1 ? formatar(totais[foco]) : undefined}
            />
          )}
        </div>
      )}
    </div>
  )
}

// ---------- Linhas com mira vertical ----------

export function GraficoLinhas({
  dados,
  series,
  altura = 220,
  formatar,
  formatarEixo = fmtCompacto,
  cabecalhoTabela = 'Dia',
  descricao,
}: {
  dados: Ponto[]
  series: Serie[]
  altura?: number
  formatar: (v: number) => string
  formatarEixo?: (v: number) => string
  cabecalhoTabela?: string
  descricao: string
}) {
  const [ref, w] = useLargura<HTMLDivElement>()
  const [ocultas, alternar] = useOcultas()
  const [tabela, setTabela] = useState(false)
  const [foco, setFoco] = useState<number | null>(null)
  const visiveis = series.filter((s) => !ocultas.has(s.id))
  const max = Math.max(0, ...dados.flatMap((p) => visiveis.map((s) => p.valores[s.id] ?? 0)))
  const { topo, marcas } = escala(max)
  const comRotuloFinal = visiveis.length > 0 && visiveis.length <= 4
  const m = { e: margemEixo(marcas, formatarEixo), d: comRotuloFinal ? 54 : 10, t: 10, b: 26 }
  const pw = Math.max(0, w - m.e - m.d)
  const ph = altura - m.t - m.b
  const x = (i: number) => m.e + (dados.length <= 1 ? pw / 2 : (pw * i) / (dados.length - 1))
  const y = (v: number) => m.t + ph - (v / topo) * ph
  const passoRotulo = Math.max(1, Math.ceil(dados.length / Math.max(1, Math.floor(pw / 60))))
  const ultimo = dados.length - 1

  // Rótulos no fim da linha só quando não se sobrepõem; senão a legenda e a dica dão conta.
  const finais = visiveis.map((s) => ({ s, v: dados[ultimo]?.valores[s.id] ?? 0 })).map((f) => ({ ...f, py: y(f.v) }))
  const ordenados = [...finais].sort((a, b) => a.py - b.py)
  const colidem = ordenados.some((f, i) => i > 0 && f.py - ordenados[i - 1].py < 14)

  const mover = (clientX: number, el: SVGRectElement) => {
    const r = el.getBoundingClientRect()
    const px = clientX - r.left
    const i = dados.length <= 1 ? 0 : Math.round((px / r.width) * (dados.length - 1))
    setFoco(Math.max(0, Math.min(ultimo, i)))
  }
  const teclado = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setFoco((f) => Math.min(ultimo, (f ?? -1) + 1))
    if (e.key === 'ArrowLeft') setFoco((f) => Math.max(0, (f ?? ultimo + 1) - 1))
  }

  return (
    <div>
      <Legenda series={series} ocultas={ocultas} alternar={alternar} forma="linha" tabela={tabela} setTabela={setTabela} />
      {tabela ? (
        <Tabela dados={dados} series={series} formatar={formatar} comTotal={false} cabecalho={cabecalhoTabela} />
      ) : (
        <div ref={ref} className="relative" style={{ height: altura }}>
          {w > 0 && (
            <svg width={w} height={altura} role="img" aria-label={descricao}>
              {marcas.map((t) => (
                <g key={t}>
                  <line x1={m.e} x2={w - m.d} y1={y(t)} y2={y(t)} stroke={t === 0 ? TINTA.base : TINTA.grade} strokeWidth={1} shapeRendering="crispEdges" />
                  <text x={m.e - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={TINTA.secundaria} style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatarEixo(t)}
                  </text>
                </g>
              ))}
              {dados.map((p, i) =>
                i % passoRotulo === 0 || i === ultimo ? (
                  <text key={i} x={x(i)} y={altura - 8} textAnchor={i === ultimo && dados.length > 1 ? 'end' : i === 0 && dados.length > 1 ? 'start' : 'middle'} fontSize={11} fill={TINTA.secundaria}>
                    {p.rotulo}
                  </text>
                ) : null,
              )}
              {foco !== null && <line x1={x(foco)} x2={x(foco)} y1={m.t} y2={m.t + ph} stroke={TINTA.base} strokeWidth={1} shapeRendering="crispEdges" />}
              {visiveis.map((s) => (
                <path key={s.id} d={dados.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.valores[s.id] ?? 0)}`).join('')} fill="none" stroke={s.cor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              ))}
              {visiveis.map((s) => {
                const i = foco ?? ultimo
                if (!dados[i]) return null
                return <circle key={s.id} cx={x(i)} cy={y(dados[i].valores[s.id] ?? 0)} r={4.5} fill={s.cor} stroke="#fff" strokeWidth={2} />
              })}
              {comRotuloFinal &&
                !colidem &&
                finais.map((f) => (
                  <text key={f.s.id} x={x(ultimo) + 9} y={f.py} dy="0.32em" fontSize={11} fontWeight={600} fill={TINTA.primaria}>
                    {formatarEixo(f.v)}
                  </text>
                ))}
              <rect
                x={m.e}
                y={m.t}
                width={pw}
                height={ph}
                fill="transparent"
                tabIndex={0}
                aria-label={`${descricao}. Use as setas para percorrer os dias.`}
                onPointerMove={(e) => mover(e.clientX, e.currentTarget)}
                onPointerDown={(e) => mover(e.clientX, e.currentTarget)}
                onPointerLeave={() => setFoco(null)}
                onFocus={() => setFoco((f) => f ?? ultimo)}
                onBlur={() => setFoco(null)}
                onKeyDown={teclado}
                style={{ outline: 'none', touchAction: 'pan-y' }}
              />
            </svg>
          )}
          {foco !== null && dados[foco] && (
            <Dica x={x(foco)} largura={w} titulo={dados[foco].titulo ?? dados[foco].rotulo} linhas={visiveis.map((s) => ({ cor: s.cor, nome: s.nome, valor: formatar(dados[foco].valores[s.id] ?? 0) }))} />
          )}
        </div>
      )}
    </div>
  )
}

// ---------- Figuras ----------

/** Barra fina de 8px dividida em partes (um todo e suas partes). */
export function BarraSegmentada({ partes, className }: { partes: { nome: string; valor: number; cor: string }[]; className?: string }) {
  const total = partes.reduce((a, p) => a + p.valor, 0)
  const visiveis = partes.filter((p) => p.valor > 0)
  return (
    <div className={cx('flex h-2 gap-[2px] rounded-full overflow-hidden bg-preenchimento', className)} role="img" aria-label={partes.map((p) => `${p.nome}: ${total ? Math.round((p.valor / total) * 100) : 0}%`).join(', ')}>
      {visiveis.map((p) => (
        <div key={p.nome} className="h-full transition-[flex-grow] duration-500" style={{ flexGrow: p.valor, background: p.cor }} />
      ))}
    </div>
  )
}

/** Tendência de 12 pontos ou menos, no tom neutro, com o período atual na cor de destaque. */
export function Sparkline({ valores, cor = SERIE.s4, largura = 96, altura = 30 }: { valores: number[]; cor?: string; largura?: number; altura?: number }) {
  if (valores.length < 2) return null
  const max = Math.max(...valores, 1)
  const pts = valores.map((v, i) => [(i / (valores.length - 1)) * (largura - 6) + 3, altura - 3 - (v / max) * (altura - 6)] as const)
  const [lx, ly] = pts[pts.length - 1]
  return (
    <svg width={largura} height={altura} aria-hidden="true" className="shrink-0">
      <path d={pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join('')} fill="none" stroke="#c7c7cc" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={3.5} fill={cor} stroke="#fff" strokeWidth={1.5} />
    </svg>
  )
}
