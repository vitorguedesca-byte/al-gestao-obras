import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { Config } from '../types'

const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function deISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const hoje = () => toISO(new Date())

export function somarDias(iso: string, n: number): string {
  const d = deISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export const diaDaSemana = (iso: string) => deISO(iso).getDay()

/** Início da semana de fechamento que contém a data. */
export function inicioSemana(iso: string, cfg: Config): string {
  const recuo = (diaDaSemana(iso) - cfg.inicioSemana + 7) % 7
  return somarDias(iso, -recuo)
}

export const diasDaSemana = (inicio: string) => Array.from({ length: 7 }, (_, i) => somarDias(inicio, i))

/** Primeira data, a partir do início da semana, que cai no dia da semana pedido. */
export function diaNaSemana(inicio: string, dow: number): string {
  return diasDaSemana(inicio).find((d) => diaDaSemana(d) === dow) ?? inicio
}

export function momentoCorte(inicio: string, cfg: Config): Date {
  const d = deISO(diaNaSemana(inicio, cfg.diaCorte))
  const [h, m] = cfg.horaCorte.split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d
}

export const diaPagamento = (inicio: string, cfg: Config) => diaNaSemana(inicio, cfg.diaPagamento)

/** Semana em que um lançamento novo entra agora: a atual, ou a próxima se o corte já passou. */
export function semanaDeLancamento(cfg: Config, agora = new Date()): string {
  const inicio = inicioSemana(toISO(agora), cfg)
  return agora > momentoCorte(inicio, cfg) ? somarDias(inicio, 7) : inicio
}

export function fmt(iso: string, padrao: string): string {
  return format(deISO(iso), padrao, { locale: ptBR })
}

export const fmtCurta = (iso: string) => fmt(iso, 'dd/MM')
export const fmtData = (iso: string) => fmt(iso, 'dd/MM/yyyy')
export const fmtSemana = (inicio: string) => `${fmtCurta(inicio)} a ${fmtCurta(somarDias(inicio, 6))}`

export function fmtMomento(isoCompleto: string): string {
  return format(new Date(isoCompleto), "dd/MM 'às' HH:mm", { locale: ptBR })
}

export const NOMES_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
