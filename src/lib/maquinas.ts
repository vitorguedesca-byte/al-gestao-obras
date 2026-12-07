import type { Dados, DocumentoEquip, Equipamento, Medidor, PlanoManutencao } from '../types'
import { deISO, hoje } from './datas'
import { numero } from './formato'

export const unidadeMedidor = (m: Medidor) => (m === 'h' ? 'h' : 'km')
export const nomeMedidor = (m: Medidor) => (m === 'h' ? 'Horímetro' : 'Odômetro')

export function fmtLeitura(valor: number, m: Medidor | 'dias') {
  return m === 'dias' ? `${numero(valor)} dias` : `${numero(valor)} ${m}`
}

const diasEntre = (a: string, b: string) => Math.round((deISO(b).getTime() - deISO(a).getTime()) / 86400000)

/** Leitura mais recente do horímetro/odômetro. */
export function leituraAtual(d: Dados, equipamentoId: string): { valor: number; data: string } | null {
  const ls = d.leituras.filter((l) => l.equipamentoId === equipamentoId)
  if (!ls.length) return null
  const ultima = ls.reduce((a, b) => (b.data > a.data || (b.data === a.data && b.valor > a.valor) ? b : a))
  return { valor: ultima.valor, data: ultima.data }
}

export type StatusPlano = 'em_dia' | 'proxima' | 'vencida'

export function situacaoPlano(d: Dados, p: PlanoManutencao, hj = hoje()) {
  const atual = p.unidade === 'dias' ? null : (leituraAtual(d, p.equipamentoId)?.valor ?? p.ultimaLeitura)
  const usado = p.unidade === 'dias' ? diasEntre(p.ultimaData, hj) : Math.max(0, (atual ?? 0) - p.ultimaLeitura)
  const restante = p.intervalo - usado
  const margem = Math.max(p.intervalo * 0.1, p.unidade === 'dias' ? 7 : 0)
  const status: StatusPlano = restante < 0 ? 'vencida' : restante <= margem ? 'proxima' : 'em_dia'
  const proxima = p.unidade === 'dias' ? null : p.ultimaLeitura + p.intervalo
  return { usado, restante, pct: Math.min(1.15, usado / p.intervalo), status, proxima, atual }
}

export function textoRestante(restante: number, unidade: Medidor | 'dias') {
  const u = unidade === 'dias' ? (Math.abs(restante) === 1 ? 'dia' : 'dias') : unidade
  return restante < 0 ? `vencida há ${numero(-restante)} ${u}` : `faltam ${numero(restante)} ${u}`
}

export type StatusDoc = 'vencido' | 'vence' | 'ok' | 'sem'

export function situacaoDoc(doc: DocumentoEquip, hj = hoje()): { status: StatusDoc; dias?: number } {
  if (!doc.vencimento) return { status: 'sem' }
  const dias = diasEntre(hj, doc.vencimento)
  return { status: dias < 0 ? 'vencido' : dias <= 30 ? 'vence' : 'ok', dias }
}

export function diasParaFimLocacao(e: Equipamento, hj = hoje()) {
  return e.locacao ? diasEntre(hj, e.locacao.fim) : null
}

export const chamadoAberto = (d: Dados, equipamentoId: string) =>
  d.manutencoes.find((m) => m.equipamentoId === equipamentoId && m.tipo === 'corretiva' && !m.concluidaEm)

export const estaParada = (d: Dados, equipamentoId: string) =>
  d.manutencoes.some((m) => m.equipamentoId === equipamentoId && !m.concluidaEm && m.parada)

/** Uso registrado nos RDOs, do mais recente para o mais antigo. */
export function usoNosRdos(d: Dados, equipamentoId: string) {
  return d.rdos
    .flatMap((r) => r.frota.filter((f) => f.equipamentoId === equipamentoId).map((f) => ({ rdo: r, f })))
    .sort((a, b) => b.rdo.data.localeCompare(a.rdo.data))
}

export function consumoMedio(d: Dados, equipamentoId: string) {
  // Só entram dias com horas e diesel lançados; um dia sem diesel preenchido distorceria a média.
  const uso = usoNosRdos(d, equipamentoId).filter((u) => u.f.horas > 0 && u.f.diesel > 0)
  const horas = uso.reduce((a, u) => a + u.f.horas, 0)
  const litros = uso.reduce((a, u) => a + u.f.diesel, 0)
  return horas > 0 ? { litrosHora: litros / horas, horas, litros } : null
}

export function resumoMaquina(d: Dados, e: Equipamento, hj = hoje()) {
  const planos = d.planos.filter((p) => p.equipamentoId === e.id).map((p) => ({ plano: p, ...situacaoPlano(d, p, hj) }))
  const ordem: Record<StatusPlano, number> = { vencida: 0, proxima: 1, em_dia: 2 }
  planos.sort((a, b) => ordem[a.status] - ordem[b.status] || a.restante / a.plano.intervalo - b.restante / b.plano.intervalo)
  const docs = d.documentos.filter((x) => x.equipamentoId === e.id).map((doc) => ({ doc, ...situacaoDoc(doc, hj) }))
  const fimLocacao = diasParaFimLocacao(e, hj)
  return {
    leitura: leituraAtual(d, e.id),
    planos,
    pior: planos[0],
    vencidas: planos.filter((p) => p.status === 'vencida').length,
    proximas: planos.filter((p) => p.status === 'proxima').length,
    docsVencidos: docs.filter((x) => x.status === 'vencido').length,
    docsVencendo: docs.filter((x) => x.status === 'vence').length,
    docs,
    parada: estaParada(d, e.id),
    chamado: chamadoAberto(d, e.id),
    fimLocacao,
    locacaoAcabando: fimLocacao !== null && fimLocacao <= 10,
  }
}

export function temAlerta(r: ReturnType<typeof resumoMaquina>) {
  return r.parada || r.vencidas > 0 || r.proximas > 0 || r.docsVencidos > 0 || r.docsVencendo > 0 || r.locacaoAcabando
}

/** Planos preventivos sugeridos ao cadastrar uma máquina, por tipo. Intervalos de exemplo: o correto é o do manual do fabricante. */
export function planosPadrao(tipo: string): [string, number, PlanoManutencao['unidade']][] {
  const t = tipo.toLowerCase()
  if (t.includes('caminh'))
    return [
      ['Troca de óleo do motor', 10000, 'km'],
      ['Revisão do sistema de freios', 20000, 'km'],
      ['Recarga do extintor', 365, 'dias'],
    ]
  if (t.includes('escavadeira'))
    return [
      ['Troca de óleo do motor e filtros', 250, 'h'],
      ['Troca dos filtros hidráulicos', 500, 'h'],
      ['Revisão geral', 2000, 'h'],
    ]
  if (t.includes('retro'))
    return [
      ['Troca de óleo do motor e filtros', 250, 'h'],
      ['Engraxamento geral', 50, 'h'],
    ]
  if (t.includes('rolo'))
    return [
      ['Troca de óleo do motor e filtros', 250, 'h'],
      ['Revisão do sistema vibratório', 1000, 'h'],
    ]
  if (t.includes('motoniveladora'))
    return [
      ['Troca de óleo do motor e filtros', 250, 'h'],
      ['Inspeção da lâmina e bordas cortantes', 500, 'h'],
    ]
  return [['Troca de óleo do motor e filtros', 250, 'h']]
}

export const TIPOS_DOCUMENTO = ['CRLV', 'Seguro', 'Contrato de locação', 'Nota fiscal de compra', 'Manual do operador', 'Laudo de inspeção', 'Certificado do operador', 'Outro']
