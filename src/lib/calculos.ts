import type { Dados, Lancamento, Presenca, Rdo, ServicoObra } from '../types'
import { diasDaSemana, momentoCorte, semanaDeLancamento, somarDias } from './datas'

export const valorPresenca = (p: Presenca) => (p === 'presente' ? 1 : p === 'meia' ? 0.5 : 0)

const soma = (ls: Lancamento[]) => ls.reduce((a, l) => a + l.valor, 0)

export const semanaFechada = (d: Dados, contratoId: string, semana: string) =>
  d.fechamentos.some((f) => f.contratoId === contratoId && f.semana === semana)

/**
 * Semana em que a construtora está lançando: a mais antiga que ainda tem rascunhos sem fechar
 * (pode estar atrasada) ou, se não houver, a semana corrente de lançamento que ainda não foi fechada.
 */
export function semanaAbertaContrato(d: Dados, contratoId: string, agora = new Date()): string {
  const pendentes = d.lancamentos
    .filter((l) => l.contratoId === contratoId && l.status === 'rascunho' && !semanaFechada(d, contratoId, l.semana))
    .map((l) => l.semana)
    .sort()
  if (pendentes.length) return pendentes[0]
  let s = semanaDeLancamento(d.config, agora)
  while (semanaFechada(d, contratoId, s)) s = somarDias(s, 7)
  return s
}

export type StatusSemana = 'aberta' | 'atrasada' | 'em_analise' | 'aprovada' | 'paga' | 'vazia'

export function statusSemana(d: Dados, contratoId: string, semana: string, agora = new Date()): StatusSemana {
  if (!semanaFechada(d, contratoId, semana)) return agora > momentoCorte(semana, d.config) ? 'atrasada' : 'aberta'
  const ativos = d.lancamentos.filter((l) => l.contratoId === contratoId && l.semana === semana && l.status !== 'recusado')
  if (!ativos.length) return 'vazia'
  if (ativos.every((l) => l.status === 'pago')) return 'paga'
  if (ativos.some((l) => l.status === 'enviado' || l.status === 'ajuste')) return 'em_analise'
  return 'aprovada'
}

/** Semana que merece atenção: a mais recente ainda não paga; se todas foram pagas, a que está aberta. */
export function semanaEmFoco(d: Dados, contratoId: string, agora = new Date()): string {
  const semanas = [...new Set(d.lancamentos.filter((l) => l.contratoId === contratoId).map((l) => l.semana))].sort()
  const pendente = semanas.find((s) => ['atrasada', 'em_analise', 'aprovada'].includes(statusSemana(d, contratoId, s, agora)))
  return pendente ?? semanaAbertaContrato(d, contratoId, agora)
}

export function totaisLancamentos(ls: Lancamento[]) {
  const por = (s: Lancamento['status']) => soma(ls.filter((l) => l.status === s))
  return {
    lancado: soma(ls.filter((l) => l.status !== 'recusado')),
    rascunho: por('rascunho'),
    emAnalise: por('enviado'),
    ajuste: por('ajuste'),
    aprovado: por('aprovado'),
    pago: por('pago'),
    recusado: por('recusado'),
  }
}

export function totaisContrato(d: Dados, contratoId: string) {
  const contrato = d.contratos.find((c) => c.id === contratoId)!
  const ls = d.lancamentos.filter((l) => l.contratoId === contratoId)
  const pags = d.pagamentos.filter((p) => p.contratoId === contratoId)
  const t = totaisLancamentos(ls)
  const pagoLiquido = pags.reduce((a, p) => a + p.liquido, 0)
  const retido = pags.reduce((a, p) => a + p.retido, 0)
  const executado = pagoLiquido + retido
  const retencaoAPagar = t.aprovado * (contrato.retencaoPct / 100)
  return {
    ...t,
    contratado: contrato.valor,
    pagoLiquido,
    retido,
    executado,
    aPagarLiquido: t.aprovado - retencaoAPagar,
    retencaoAPagar,
    saldo: contrato.valor - executado - t.aprovado,
  }
}

export const precisaDiretoria = (d: Dados, l: Lancamento) =>
  l.valor > d.config.limiteDiretoria && (l.status === 'enviado' || l.status === 'rascunho')

// ---------- Equipe própria ----------

export function apuracao(d: Dados, funcionarioId: string, semana: string) {
  const f = d.funcionarios.find((x) => x.id === funcionarioId)!
  const dias = diasDaSemana(semana)
  const aps = d.apontamentos.filter((a) => a.funcionarioId === funcionarioId && dias.includes(a.data))
  const diasTrabalhados = aps.reduce((a, x) => a + valorPresenca(x.presenca), 0)
  const presencas = aps.filter((a) => a.presenca === 'presente').length
  const meias = aps.filter((a) => a.presenca === 'meia').length
  const faltas = aps.filter((a) => a.presenca === 'falta').length
  const horasExtras = aps.reduce((a, x) => a + x.horasExtras, 0)
  const vales = d.vales.filter((v) => v.funcionarioId === funcionarioId && dias.includes(v.data))
  const totalVales = vales.reduce((a, v) => a + v.valor, 0)
  const pagamento = d.pagamentosEquipe.find((p) => p.funcionarioId === funcionarioId && p.semana === semana)

  let valorDias = 0
  let valorHE = 0
  if (f.tipo === 'diarista' && f.diaria) {
    valorDias = diasTrabalhados * f.diaria
    valorHE = horasExtras * (f.diaria / d.config.horasDia) * (1 + d.config.heDiaristaPct / 100)
  }
  const bruto = valorDias + valorHE
  return {
    funcionario: f,
    apontamentos: aps,
    diasTrabalhados,
    presencas,
    meias,
    faltas,
    horasExtras,
    valorDias,
    valorHE,
    bruto,
    vales,
    totalVales,
    liquido: Math.max(0, bruto - totalVales),
    pagamento,
  }
}

export function efetivoDoDia(d: Dados, obraId: string, data: string) {
  const aps = d.apontamentos.filter((a) => a.obraId === obraId && a.data === data && a.presenca !== 'falta')
  const porFuncao = new Map<string, number>()
  for (const a of aps) {
    const f = d.funcionarios.find((x) => x.id === a.funcionarioId)
    if (!f) continue
    porFuncao.set(f.funcao, (porFuncao.get(f.funcao) ?? 0) + 1)
  }
  return {
    total: aps.length,
    porFuncao: [...porFuncao.entries()].sort((a, b) => b[1] - a[1]),
    apontado: d.apontamentos.some((a) => a.obraId === obraId && a.data === data),
  }
}

// ---------- RDO ----------

export function acumulado(d: Dados, s: ServicoObra, ateData: string) {
  return (
    s.executadoAntes +
    d.rdos.filter((r) => r.obraId === s.obraId && r.data <= ateData).reduce((a, r) => a + (r.producao[s.id] ?? 0), 0)
  )
}

export function desempenhoFrentes(d: Dados, obraId: string, ateData: string) {
  const obra = d.obras.find((o) => o.id === obraId)
  if (!obra) return []
  return obra.frentes.map((frente) => {
    const ss = d.servicos.filter((s) => s.obraId === obraId && s.frente === frente && s.previsto > 0)
    const pct = ss.length ? ss.reduce((a, s) => a + Math.min(1, acumulado(d, s, ateData) / s.previsto), 0) / ss.length : 0
    return { frente, pct }
  })
}

export function kpisRdo(d: Dados, rdo: Rdo) {
  const efetivo = efetivoDoDia(d, rdo.obraId, rdo.data)
  return {
    efetivo,
    frotaMobilizada: rdo.frota.length,
    operando: rdo.frota.filter((f) => f.status === 'operando').length,
    diesel: rdo.frota.reduce((a, f) => a + f.diesel, 0),
    horasMaquina: rdo.frota.reduce((a, f) => a + f.horas, 0),
  }
}

export const numeroRdo = (r: Rdo) => `${String(r.numero).padStart(3, '0')}/${r.data.slice(0, 4)}`
