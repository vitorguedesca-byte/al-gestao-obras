import { Package, Receipt, Ruler, Truck, Users, type LucideIcon } from 'lucide-react'
import type { StatusLancamento, TipoLancamento } from '../types'
import type { StatusSemana } from '../lib/calculos'
import { cx, IconeTile, type NomeCor } from './ui'

const STATUS: Record<StatusLancamento, { rotulo: string; cor: string }> = {
  rascunho: { rotulo: 'Rascunho', cor: 'bg-grafite-300/30 text-grafite-700' },
  enviado: { rotulo: 'Em análise', cor: 'bg-blue-50 text-blue-700 ring-blue-200' },
  aprovado: { rotulo: 'Aprovado', cor: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  ajuste: { rotulo: 'Ajuste pedido', cor: 'bg-ouro-500 text-grafite-950' },
  recusado: { rotulo: 'Recusado', cor: 'bg-red-50 text-red-700 ring-red-200' },
  pago: { rotulo: 'Pago', cor: 'bg-grafite-900 text-white' },
}

const SEMANA: Record<StatusSemana, { rotulo: string; cor: string }> = {
  aberta: { rotulo: 'Lançando', cor: 'bg-grafite-300/30 text-grafite-700' },
  atrasada: { rotulo: 'Corte vencido', cor: 'bg-red-50 text-red-700 ring-red-200' },
  em_analise: { rotulo: 'Em análise', cor: 'bg-blue-50 text-blue-700 ring-blue-200' },
  aprovada: { rotulo: 'Aprovada · a pagar', cor: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  paga: { rotulo: 'Paga', cor: 'bg-grafite-900 text-white' },
  vazia: { rotulo: 'Sem lançamentos', cor: 'bg-grafite-300/30 text-grafite-500' },
}

const pill = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-transparent whitespace-nowrap'

export const SeloStatus = ({ status }: { status: StatusLancamento }) => <span className={cx(pill, STATUS[status].cor)}>{STATUS[status].rotulo}</span>
export const SeloSemana = ({ status }: { status: StatusSemana }) => <span className={cx(pill, SEMANA[status].cor)}>{SEMANA[status].rotulo}</span>
export const rotuloStatus = (s: StatusLancamento) => STATUS[s].rotulo

export const TIPOS: Record<TipoLancamento, { rotulo: string; icone: LucideIcon; anexo: string }> = {
  mao_de_obra: { rotulo: 'Mão de obra', icone: Users, anexo: 'Lista de presença' },
  material: { rotulo: 'Material', icone: Package, anexo: 'Foto da nota fiscal ou recibo' },
  servico: { rotulo: 'Serviço medido', icone: Ruler, anexo: 'Fotos do serviço' },
  equipamento: { rotulo: 'Equipamento', icone: Truck, anexo: 'Contrato ou nota da locação' },
  outros: { rotulo: 'Outros', icone: Receipt, anexo: 'Comprovante' },
}

const COR_TIPO: Record<TipoLancamento, NomeCor> = { mao_de_obra: 'cinza', material: 'cinza', servico: 'cinza', equipamento: 'cinza', outros: 'cinza' }

export function IconeTipo({ tipo }: { tipo: TipoLancamento }) {
  return (
    <span title={TIPOS[tipo].rotulo}>
      <IconeTile icone={TIPOS[tipo].icone} cor={COR_TIPO[tipo]} />
    </span>
  )
}
