// Números do Resumo, sempre filtrados pela mesma obra e pelo mesmo período.
import type { Dados } from '../types'
import { apuracao, desempenhoFrentes, efetivoDoDia, totaisContrato } from './calculos'
import { deISO, diaDaSemana, diaPagamento, diasDaSemana, fmtCurta, hoje, inicioSemana, somarDias } from './datas'
import { resumoMaquina } from './maquinas'

export type FiltroObra = 'todas' | string

const daObra = (filtro: FiltroObra, obraId: string) => filtro === 'todas' || filtro === obraId

export function semanasDoPeriodo(d: Dados, n: number, hj = hoje()) {
  const s0 = inicioSemana(hj, d.config)
  return Array.from({ length: n }, (_, i) => somarDias(s0, -7 * (n - 1 - i)))
}

/** Gasto por semana: construtoras (aprovado ou pago), diárias apuradas e manutenção concluída. */
export function gastosPorSemana(d: Dados, semanas: string[], filtro: FiltroObra) {
  const contratos = d.contratos.filter((c) => daObra(filtro, c.obraId)).map((c) => c.id)
  const diaristas = d.funcionarios.filter((f) => f.tipo === 'diarista' && daObra(filtro, f.obraId))
  const equips = new Set(d.equipamentos.filter((e) => daObra(filtro, e.obraId)).map((e) => e.id))
  return semanas.map((s) => {
    const dias = diasDaSemana(s)
    const construtoras = d.lancamentos
      .filter((l) => contratos.includes(l.contratoId) && l.semana === s && (l.status === 'aprovado' || l.status === 'pago'))
      .reduce((a, l) => a + l.valor, 0)
    const diarias = diaristas.reduce((a, f) => a + apuracao(d, f.id, s).bruto, 0)
    const manutencao = d.manutencoes.filter((m) => m.concluidaEm && dias.includes(m.concluidaEm) && equips.has(m.equipamentoId)).reduce((a, m) => a + (m.custo ?? 0), 0)
    return { semana: s, construtoras, diarias, manutencao }
  })
}

/** Produção por dia de RDO das obras no filtro, agrupada pelos serviços medidos em m³. */
export function producaoDiaria(d: Dados, filtro: FiltroObra, desde: string) {
  const servicos = d.servicos.filter((s) => daObra(filtro, s.obraId) && s.unidade === 'm³')
  const rdos = d.rdos.filter((r) => daObra(filtro, r.obraId) && r.data >= desde).sort((a, b) => a.data.localeCompare(b.data))
  const datas = [...new Set(rdos.map((r) => r.data))]
  const nomes = [...new Set(servicos.map((s) => s.nome))]
  return {
    nomes,
    pontos: datas.map((data) => {
      const valores: Record<string, number> = {}
      for (const nome of nomes) {
        const ids = servicos.filter((s) => s.nome === nome).map((s) => s.id)
        valores[nome] = rdos.filter((r) => r.data === data).reduce((a, r) => a + ids.reduce((b, id) => b + (r.producao[id] ?? 0), 0), 0)
      }
      return { data, valores }
    }),
  }
}

export function dieselPorDia(d: Dados, filtro: FiltroObra, desde: string) {
  const rdos = d.rdos.filter((r) => daObra(filtro, r.obraId) && r.data >= desde)
  const datas = [...new Set(rdos.map((r) => r.data))].sort()
  return datas.map((data) => ({ data, litros: rdos.filter((r) => r.data === data).reduce((a, r) => a + r.frota.reduce((b, f) => b + f.diesel, 0), 0) }))
}

export function resumoPagamentos(d: Dados, filtro: FiltroObra, hj = hoje()) {
  const s0 = inicioSemana(hj, d.config)
  const contratos = d.contratos.filter((c) => daObra(filtro, c.obraId))
  const tcs = contratos.map((c) => ({ c, t: totaisContrato(d, c.id) }))
  const construtoras = tcs.reduce((a, x) => a + x.t.aPagarLiquido, 0)
  const emAnalise = tcs.reduce((a, x) => a + x.t.emAnalise, 0)
  const qtdAnalise = d.lancamentos.filter((l) => l.status === 'enviado' && contratos.some((c) => c.id === l.contratoId)).length
  const diaristas = d.funcionarios.filter((f) => f.tipo === 'diarista' && f.ativo && daObra(filtro, f.obraId)).map((f) => apuracao(d, f.id, s0))
  const diarias = diaristas.filter((a) => !a.pagamento).reduce((a, x) => a + x.liquido, 0)
  return { construtoras, diarias, total: construtoras + diarias, emAnalise, qtdAnalise, diaPagamento: diaPagamento(s0, d.config), contratos: tcs }
}

export function resumoEquipe(d: Dados, filtro: FiltroObra, hj = hoje()) {
  const obras = d.obras.filter((o) => o.modalidade === 'propria' && !o.encerrada && daObra(filtro, o.id))
  // Último dia útil antes de hoje, para comparar quando a chamada de hoje ainda não foi feita.
  let ontem = somarDias(hj, -1)
  while (diaDaSemana(ontem) === 0) ontem = somarDias(ontem, -1)
  return obras.map((o) => {
    const equipe = d.funcionarios.filter((f) => f.ativo && f.obraId === o.id)
    const hojeEf = efetivoDoDia(d, o.id, hj)
    const ontemEf = efetivoDoDia(d, o.id, ontem)
    return { obra: o, total: equipe.length, clt: equipe.filter((f) => f.tipo === 'clt').length, diaristas: equipe.filter((f) => f.tipo === 'diarista').length, hoje: hojeEf, ontem: ontemEf, dataOntem: ontem }
  })
}

export function resumoFrota(d: Dados, filtro: FiltroObra, hj = hoje()) {
  const lista = d.equipamentos.filter((e) => e.ativo && daObra(filtro, e.obraId)).map((e) => ({ e, r: resumoMaquina(d, e, hj) }))
  return {
    lista,
    total: lista.length,
    paradas: lista.filter((x) => x.r.parada).length,
    vencidas: lista.reduce((a, x) => a + x.r.vencidas, 0),
    proximas: lista.reduce((a, x) => a + x.r.proximas, 0),
    docs: lista.reduce((a, x) => a + x.r.docsVencidos + x.r.docsVencendo, 0),
  }
}

export function avancoObras(d: Dados, filtro: FiltroObra, hj = hoje()) {
  return d.obras.filter((o) => o.modalidade === 'propria' && !o.encerrada && daObra(filtro, o.id)).map((o) => ({ obra: o, frentes: desempenhoFrentes(d, o.id, hj) }))
}

export const rotuloSemana = (s: string) => fmtCurta(s)
export const rotuloDia = (iso: string) => `${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][deISO(iso).getDay()]} ${fmtCurta(iso)}`
