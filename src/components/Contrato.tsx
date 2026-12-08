import { useState, type ReactNode } from 'react'
import { ChevronDown, Receipt } from 'lucide-react'
import type { Contrato, Lancamento } from '../types'
import { useContratoDoUsuario, useContratosDoUsuario, useStore } from '../store/store'
import { statusSemana, totaisContrato, totaisLancamentos } from '../lib/calculos'
import { fmtData, fmtSemana } from '../lib/datas'
import { dinheiro } from '../lib/formato'
import { Barra, Cartao, cx, Selecao, Vazio } from './ui'
import { SeloSemana } from './status'
import { LinhaLancamento, MiniaturaAnexo } from './Lancamentos'

/**
 * Nome da obra no portal da construtora. Quem vê mais de uma obra (o responsável, ou um encarregado com várias)
 * escolhe aqui qual está olhando.
 */
export function ObraDoPortal({ prefixo }: { prefixo?: string }) {
  const dados = useStore()
  const lista = useContratosDoUsuario()
  const atual = useContratoDoUsuario()
  const nomeObra = (c: Contrato) => dados.obras.find((o) => o.id === c.obraId)?.nome ?? 'Obra'
  if (!atual) return null
  if (lista.length < 2)
    return (
      <>
        {prefixo && `${prefixo} · `}
        {nomeObra(atual)}
      </>
    )
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {prefixo && <span>{prefixo} ·</span>}
      <Selecao aria-label="Obra" value={atual.id} onChange={(e) => dados.escolherContratoPortal(e.target.value)} className="w-auto h-9 text-[15px] font-medium text-grafite-900">
        {lista.map((c) => (
          <option key={c.id} value={c.id}>
            {nomeObra(c)}
          </option>
        ))}
      </Selecao>
    </span>
  )
}

export function ResumoContrato({ contrato }: { contrato: Contrato }) {
  const dados = useStore()
  const t = totaisContrato(dados, contrato.id)
  const pct = t.contratado ? t.executado / t.contratado : 0
  return (
    <Cartao className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-grafite-500">{contrato.modalidade === 'empreitada' ? 'Empreitada' : 'Administração'}</div>
          <div className="text-sm text-grafite-700 mt-0.5">{contrato.descricao}</div>
        </div>
        {contrato.retencaoPct > 0 && <span className="text-xs font-semibold rounded-full bg-fundo px-2 py-1">Retenção técnica {contrato.retencaoPct}%</span>}
      </div>
      <div className="mt-4 flex items-end justify-between text-sm">
        <span>
          <b className="text-lg">{dinheiro(t.executado)}</b> <span className="text-grafite-500">executado de {dinheiro(t.contratado)}</span>
        </span>
        <span className="font-semibold">{Math.round(pct * 100)}%</span>
      </div>
      <Barra pct={pct} className="mt-1.5" />
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-sm">
        <div>
          <dt className="text-grafite-500">Pago (líquido)</dt>
          <dd className="font-semibold">{dinheiro(t.pagoLiquido)}</dd>
        </div>
        <div>
          <dt className="text-grafite-500">Retido</dt>
          <dd className="font-semibold">{dinheiro(t.retido)}</dd>
        </div>
        <div>
          <dt className="text-grafite-500">Aprovado a pagar</dt>
          <dd className="font-semibold text-emerald-800">{dinheiro(t.aprovado)}</dd>
        </div>
        <div>
          <dt className="text-grafite-500">Saldo do contrato</dt>
          <dd className="font-semibold">{dinheiro(t.saldo)}</dd>
        </div>
      </dl>
    </Cartao>
  )
}

export function ListaSemanas({ contratoId, onAbrir, acoes }: { contratoId: string; onAbrir: (id: string) => void; acoes?: (l: Lancamento) => ReactNode }) {
  const dados = useStore()
  const ls = dados.lancamentos.filter((l) => l.contratoId === contratoId)
  const semanas = [...new Set(ls.map((l) => l.semana))].sort().reverse()
  const [abertas, setAbertas] = useState<Set<string>>(() => new Set(semanas.slice(0, 1)))
  if (!semanas.length) return <Vazio icone={Receipt} titulo="Nenhum lançamento ainda" />
  const alternar = (s: string) =>
    setAbertas((a) => {
      const n = new Set(a)
      if (n.has(s)) n.delete(s)
      else n.add(s)
      return n
    })
  return (
    <div className="space-y-3">
      {semanas.map((s) => {
        const daSemana = ls.filter((l) => l.semana === s)
        const t = totaisLancamentos(daSemana)
        const aberta = abertas.has(s)
        return (
          <Cartao key={s}>
            <button onClick={() => alternar(s)} className="w-full flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left">
              <ChevronDown className={cx('size-5 text-grafite-500 transition-transform', !aberta && '-rotate-90')} />
              <span className="font-bold">Semana {fmtSemana(s)}</span>
              <SeloSemana status={statusSemana(dados, contratoId, s)} />
              <span className="ml-auto text-sm text-grafite-500">
                {daSemana.length} itens · <b className="text-grafite-900">{dinheiro(t.lancado)}</b>
              </span>
            </button>
            {aberta && (
              <div className="divide-y divide-black/5 border-t border-black/5">
                {daSemana.map((l) => (
                  <LinhaLancamento key={l.id} l={l} onAbrir={() => onAbrir(l.id)} acoes={acoes?.(l)} />
                ))}
              </div>
            )}
          </Cartao>
        )
      })}
    </div>
  )
}

export function ListaPagamentos({ contratoId }: { contratoId: string }) {
  const dados = useStore()
  const pags = dados.pagamentos.filter((p) => p.contratoId === contratoId).sort((a, b) => b.data.localeCompare(a.data))
  if (!pags.length) return <Vazio icone={Receipt} titulo="Nenhum pagamento registrado" />
  return (
    <Cartao>
      <div className="divide-y divide-black/5">
        {pags.map((p) => (
          <div key={p.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Pago em {fmtData(p.data)}</div>
              <div className="text-xs text-grafite-500">
                {p.lancamentoIds.length} lançamentos · bruto {dinheiro(p.bruto)}
                {p.retido > 0 && <> · retido {dinheiro(p.retido)}</>} · por {p.registradoPor}
              </div>
              {p.obs && <div className="text-xs text-grafite-700 mt-1">{p.obs}</div>}
            </div>
            {p.comprovante && <MiniaturaAnexo a={p.comprovante} />}
            <div className="text-right font-bold text-lg">{dinheiro(p.liquido)}</div>
          </div>
        ))}
      </div>
    </Cartao>
  )
}
