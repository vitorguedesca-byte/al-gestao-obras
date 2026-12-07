import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type PointerEvent as EventoPonteiro,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { X, type LucideIcon } from 'lucide-react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** Vibração curta nos momentos que importam (aprovar, pagar, concluir). Só funciona onde o aparelho suporta. */
export const retorno = () => {
  try {
    navigator.vibrate?.(8)
  } catch {
    /* sem suporte */
  }
}

// ---------- Tons da logo para ícones e marcas ----------

/**
 * Só grafite e dourado (os tons da logo), com um cinza neutro e o vermelho reservado ao que é crítico.
 * Os nomes antigos continuam valendo para não quebrar as telas: todos caem nesses tons.
 */
export const COR = {
  grafite: '#2e2e2e',
  ouro: '#f8b000',
  vermelho: '#e5352b',
  cinza: '#8e8e93',
  azul: '#48484a',
  verde: '#2e2e2e',
  laranja: '#e09e00',
  indigo: '#48484a',
  teal: '#6e6e73',
  roxo: '#48484a',
  marrom: '#6e6e73',
} as const
export type NomeCor = keyof typeof COR

/** Estilo do quadradinho do ícone: grafite com ícone dourado (como a logo), dourado, alerta, ou neutro claro. */
function estiloTile(cor: NomeCor) {
  if (cor === 'grafite') return { fundo: COR.grafite, tinta: COR.ouro }
  if (cor === 'ouro') return { fundo: COR.ouro, tinta: '#1d1d1f' }
  if (cor === 'vermelho') return { fundo: '#fde6e5', tinta: '#c4161c' }
  return { fundo: 'rgba(118,118,128,0.12)', tinta: '#2e2e2e' }
}

export function IconeTile({ icone: I, cor = 'cinza', tamanho = 'md' }: { icone: LucideIcon; cor?: NomeCor; tamanho?: 'sm' | 'md' | 'lg' }) {
  const t = tamanho === 'sm' ? 'size-6 rounded-[7px]' : tamanho === 'lg' ? 'size-10 rounded-[11px]' : 'size-8 rounded-[9px]'
  const i = tamanho === 'sm' ? 'size-3.5' : tamanho === 'lg' ? 'size-5' : 'size-[18px]'
  const e = estiloTile(cor)
  return (
    <span className={cx('grid place-items-center shrink-0', t)} style={{ background: e.fundo, color: e.tinta }}>
      <I className={i} strokeWidth={2.1} />
    </span>
  )
}

// ---------- Botões ----------

type Variante = 'primario' | 'escuro' | 'secundario' | 'perigo' | 'fantasma' | 'sucesso'
const variantes: Record<Variante, string> = {
  primario: 'bg-ouro-500 text-grafite-950 hover:bg-ouro-400 font-semibold',
  escuro: 'bg-grafite-900 text-white hover:bg-grafite-800 font-semibold',
  secundario: 'bg-preenchimento text-grafite-900 hover:bg-[rgba(118,118,128,0.18)] font-medium',
  perigo: 'bg-red-50 text-red-700 hover:bg-red-100 font-medium',
  sucesso: 'bg-grafite-800 text-white hover:bg-grafite-900 font-semibold',
  fantasma: 'text-grafite-900 hover:bg-preenchimento font-medium',
}

export function Botao({
  variante = 'secundario',
  tamanho = 'md',
  icone: Icone,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; tamanho?: 'sm' | 'md' | 'lg'; icone?: LucideIcon }) {
  const soIcone = !children
  const t = soIcone
    ? tamanho === 'sm'
      ? 'size-8'
      : tamanho === 'lg'
        ? 'size-11'
        : 'size-9'
    : tamanho === 'sm'
      ? 'h-8 px-3 text-[13px] gap-1.5'
      : tamanho === 'lg'
        ? 'h-11 px-5 text-[16px] gap-2'
        : 'h-9 px-4 text-[14px] gap-1.5'
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center rounded-full whitespace-nowrap select-none',
        'transition-[transform,background-color,opacity] duration-100 ease-out active:scale-[0.97]',
        'disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
        t,
        variantes[variante],
        className,
      )}
      {...rest}
    >
      {Icone && <Icone className={tamanho === 'sm' ? 'size-4' : 'size-[17px]'} strokeWidth={2.2} />}
      {children}
    </button>
  )
}

// ---------- Superfícies ----------

export function Cartao({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('bg-white rounded-[20px] shadow-[0_1px_2px_rgba(0,0,0,0.03),0_4px_14px_rgba(0,0,0,0.035)]', className)}>{children}</div>
}

export function TituloSecao({ children, acao }: { numero?: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-2.5 px-1">
      <h2 className="text-[19px] font-semibold tracking-[-0.016em] text-grafite-900 leading-tight">{children}</h2>
      {acao}
    </div>
  )
}

export function CabecalhoPagina({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 mb-6">
      <div className="min-w-0">
        <h1 className="text-[30px] sm:text-[34px] font-bold tracking-[-0.024em] leading-[1.08] text-grafite-900">{titulo}</h1>
        {subtitulo && <div className="text-[15px] text-grafite-500 mt-1.5">{subtitulo}</div>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  )
}

const TOM_KPI: Record<string, NomeCor> = { neutro: 'cinza', ouro: 'ouro', azul: 'azul', laranja: 'laranja', verde: 'verde' }

export function Kpi({ valor, rotulo, detalhe, tom = 'neutro', icone }: { valor: ReactNode; rotulo: string; detalhe?: ReactNode; tom?: 'neutro' | 'ouro' | 'azul' | 'laranja' | 'verde'; icone?: LucideIcon }) {
  return (
    <Cartao className="p-4">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-grafite-700">
        {icone ? <IconeTile icone={icone} cor={TOM_KPI[tom]} tamanho="sm" /> : <span className="size-2 rounded-full" style={{ background: COR[TOM_KPI[tom]] }} />}
        {rotulo}
      </div>
      <div className="text-[20px] sm:text-[28px] font-semibold tracking-[-0.022em] leading-none mt-3 text-grafite-900 whitespace-nowrap">{valor}</div>
      {detalhe && <div className="text-[13px] text-grafite-500 mt-1.5">{detalhe}</div>}
    </Cartao>
  )
}

export function Vazio({ icone: Icone, titulo, texto, acao }: { icone: LucideIcon; titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <div className="text-center py-12 px-4">
      <Icone className="size-10 mx-auto text-grafite-300" strokeWidth={1.5} />
      <div className="font-semibold text-[17px] mt-3">{titulo}</div>
      {texto && <p className="text-[14px] text-grafite-500 mt-1 max-w-sm mx-auto">{texto}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  )
}

// ---------- Folha (sheet) ----------

const ehCelular = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
/** Resistência progressiva além do limite (rubber band), constante 0,55 como no iOS. */
const elastico = (excesso: number, dimensao: number, c = 0.55) => (excesso * dimensao * c) / (dimensao + c * Math.abs(excesso))

export function Modal({ aberto, onFechar, titulo, children, rodape, largo }: { aberto: boolean; onFechar: () => void; titulo: string; children: ReactNode; rodape?: ReactNode; largo?: boolean }) {
  const [saindo, setSaindo] = useState(false)
  const folha = useRef<HTMLDivElement>(null)
  const arraste = useRef<{ y0: number; pontos: { y: number; t: number }[]; dy: number } | null>(null)

  const fechar = useCallback(() => {
    if (saindo) return
    setSaindo(true)
    window.setTimeout(() => {
      setSaindo(false)
      onFechar()
    }, ehCelular() ? 260 : 170)
  }, [onFechar, saindo])

  useEffect(() => {
    if (!aberto) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    document.addEventListener('keydown', esc)
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = anterior
    }
  }, [aberto, fechar])

  if (!aberto) return null

  // Arrastar para baixo fecha a folha no celular; acompanha o dedo 1:1 e usa a velocidade ao soltar.
  const aoPressionar = (e: EventoPonteiro) => {
    if (!ehCelular() || !folha.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    arraste.current = { y0: e.clientY, pontos: [{ y: e.clientY, t: performance.now() }], dy: 0 }
    folha.current.style.transition = 'none'
    folha.current.style.animation = 'none'
  }
  const aoMover = (e: EventoPonteiro) => {
    const a = arraste.current
    if (!a || !folha.current) return
    const bruto = e.clientY - a.y0
    a.dy = bruto < 0 ? elastico(bruto, folha.current.offsetHeight) : bruto
    a.pontos = [...a.pontos.filter((p) => performance.now() - p.t < 100), { y: e.clientY, t: performance.now() }]
    folha.current.style.transform = `translateY(${a.dy}px)`
  }
  const aoSoltar = () => {
    const a = arraste.current
    const el = folha.current
    arraste.current = null
    if (!a || !el) return
    const p0 = a.pontos[0]
    const p1 = a.pontos[a.pontos.length - 1]
    const velocidade = p1.t > p0.t ? (p1.y - p0.y) / (p1.t - p0.t) : 0
    if (a.dy > el.offsetHeight * 0.28 || velocidade > 0.6) {
      el.style.transition = 'transform 240ms cubic-bezier(0.32, 0.72, 0, 1)'
      el.style.transform = 'translateY(100%)'
      window.setTimeout(onFechar, 230)
    } else {
      el.style.transition = 'transform 420ms cubic-bezier(0.32, 0.72, 0, 1)'
      el.style.transform = 'translateY(0)'
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 print:hidden">
      <div
        className="absolute inset-0 bg-black/35"
        style={{ animation: `${saindo ? 'veu-sai' : 'veu-entra'} ${saindo ? 200 : 300}ms ease-out both` }}
        onClick={fechar}
      />
      <div
        ref={folha}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={cx(
          'relative bg-white w-full rounded-t-[28px] sm:rounded-[24px] max-h-[94dvh] sm:max-h-[88dvh] flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.22)]',
          saindo
            ? 'max-sm:[animation:folha-desce_260ms_var(--ease-apple)_both] sm:[animation:dialogo-some_170ms_ease-in_both]'
            : 'max-sm:[animation:folha-sobe_480ms_var(--ease-apple)_both] sm:[animation:dialogo-surge_240ms_var(--ease-apple)_both]',
          largo ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="touch-none sm:touch-auto cursor-grab sm:cursor-auto" onPointerDown={aoPressionar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}>
          <div className="sm:hidden mx-auto mt-2 h-[5px] w-9 rounded-full bg-grafite-300" />
          <div className="flex items-center justify-between gap-3 px-5 pt-3 sm:pt-5 pb-3">
            <h3 className="font-semibold text-[19px] tracking-[-0.016em]">{titulo}</h3>
            <button onClick={fechar} className="grid place-items-center size-8 -mr-1 rounded-full bg-preenchimento text-grafite-700 active:scale-[0.94] transition-transform duration-100" aria-label="Fechar">
              <X className="size-4" strokeWidth={2.6} />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-5 pt-1 flex-1">{children}</div>
        {rodape && <div className="px-5 py-3.5 flex flex-wrap justify-end gap-2 border-t border-separador pb-[max(0.875rem,env(safe-area-inset-bottom))]">{rodape}</div>}
      </div>
    </div>
  )
}

// ---------- Formulário ----------

export function Campo({ rotulo, dica, children, className }: { rotulo: string; dica?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="block text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">{rotulo}</span>
      {children}
      {dica && <span className="block text-[12px] text-grafite-500 mt-1.5 px-0.5">{dica}</span>}
    </label>
  )
}

const baseInput =
  'rounded-[12px] border border-grafite-300 bg-white px-3 text-[15px] text-grafite-900 outline-none placeholder:text-grafite-500/70 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15 transition-[border-color,box-shadow] duration-150'
/** Ocupa a largura toda, a não ser que a tela peça uma largura própria (w-…). */
const largura = (className?: string) => (/(^|\s)w-/.test(className ?? '') ? '' : 'w-full')

export const Entrada = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input className={cx(baseInput, 'h-10', largura(className), className)} {...p} />
export const Selecao = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select className={cx(baseInput, 'h-10 pr-8', largura(className), className)} {...p} />
export const AreaTexto = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className={cx(baseInput, 'py-2.5 min-h-24', largura(className), className)} {...p} />

// ---------- Controle segmentado ----------

export function Abas<T extends string>({ abas, ativa, onMudar, className }: { abas: { id: T; rotulo: string; contador?: number }[]; ativa: T; onMudar: (id: T) => void; className?: string }) {
  return (
    <div className={cx('mb-4 -mx-1 px-1 overflow-x-auto [scrollbar-width:none]', className)}>
      <div role="tablist" className="inline-flex gap-0.5 p-[3px] rounded-[11px] bg-preenchimento">
        {abas.map((a) => (
          <button
            key={a.id}
            role="tab"
            aria-selected={ativa === a.id}
            onClick={() => onMudar(a.id)}
            className={cx(
              'inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[8px] text-[13px] whitespace-nowrap transition-[background-color,box-shadow,color] duration-200 ease-out active:scale-[0.97]',
              ativa === a.id ? 'bg-white text-grafite-900 font-semibold shadow-[0_3px_8px_rgba(0,0,0,0.12),0_1px_1px_rgba(0,0,0,0.04)]' : 'text-grafite-700 font-medium hover:text-grafite-900',
            )}
          >
            {a.rotulo}
            {a.contador ? <span className="min-w-[18px] h-[18px] grid place-items-center rounded-full bg-grafite-800 text-ouro-400 text-[11px] font-semibold px-1">{a.contador}</span> : null}
          </button>
        ))}
      </div>
    </div>
  )
}

export const Segmentado = Abas

// ---------- Indicadores ----------

export function Barra({ pct, className, cor }: { pct: number; className?: string; cor?: string }) {
  return (
    <div className={cx('h-2 rounded-full bg-preenchimento overflow-hidden', className)}>
      <div className="h-full rounded-full transition-[width] duration-500 ease-[var(--ease-apple)]" style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%`, background: cor ?? COR.ouro }} />
    </div>
  )
}

export function Aviso({ tom = 'ouro', icone: Icone, children }: { tom?: 'ouro' | 'vermelho' | 'azul'; icone?: LucideIcon; children: ReactNode }) {
  const c = { ouro: 'bg-ouro-50 text-ouro-700', vermelho: 'bg-red-50 text-red-800', azul: 'bg-preenchimento text-grafite-800' }[tom]
  return (
    <div className={cx('flex gap-2.5 items-start rounded-[14px] px-3.5 py-3 text-[14px]', c)}>
      {Icone && <Icone className="size-[18px] shrink-0 mt-px" strokeWidth={2.2} />}
      <div className="min-w-0">{children}</div>
    </div>
  )
}
