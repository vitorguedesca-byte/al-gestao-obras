import { AlarmClock, Banknote, CalendarClock, ClipboardCheck, FileText, FileWarning, Inbox, ShieldAlert, Wallet, Wrench, type LucideIcon } from 'lucide-react'
import type { Dados } from '../types'
import type { NomeCor } from '../components/ui'
import { apuracao, efetivoDoDia, precisaDiretoria, semanaAbertaContrato, statusSemana, totaisContrato } from './calculos'
import { diaDaSemana, fmtSemana, hoje, inicioSemana, NOMES_DIAS } from './datas'
import { dinheiro } from './formato'
import { resumoMaquina } from './maquinas'

export type Categoria = 'pagamentos' | 'canteiro' | 'maquinas'

export interface Tarefa {
  icone: LucideIcon
  cor: NomeCor
  texto: string
  detalhe?: string
  para: string
  categoria: Categoria
  /** obras a que a tarefa se refere; vazio = geral */
  obraIds: string[]
}

/** Tudo o que pede ação hoje, na ordem em que vale a pena resolver. */
export function tarefasDoDia(d: Dados, hj = hoje()): Tarefa[] {
  const t: Tarefa[] = []
  const s0 = inicioSemana(hj, d.config)

  for (const c of d.contratos) {
    const construtora = d.construtoras.find((x) => x.id === c.construtoraId)!
    const tc = totaisContrato(d, c.id)
    const enviados = d.lancamentos.filter((l) => l.contratoId === c.id && l.status === 'enviado')
    const aberta = semanaAbertaContrato(d, c.id)
    const base = { categoria: 'pagamentos' as const, obraIds: [c.obraId], para: `/construtoras/${c.id}` }
    if (enviados.length) t.push({ ...base, icone: Inbox, cor: 'azul', texto: `Analisar ${enviados.length} lançamento${enviados.length > 1 ? 's' : ''} da ${construtora.nome}`, detalhe: dinheiro(tc.emAnalise) })
    if (tc.aprovado > 0) t.push({ ...base, icone: Banknote, cor: 'verde', texto: `Pagar a ${construtora.nome}`, detalhe: `${dinheiro(tc.aPagarLiquido)} aprovados` })
    if (statusSemana(d, c.id, aberta) === 'atrasada')
      t.push({ ...base, icone: AlarmClock, cor: 'vermelho', texto: `${construtora.nome} não fechou a semana ${fmtSemana(aberta)}`, detalhe: `O corte era ${NOMES_DIAS[d.config.diaCorte]} às ${d.config.horaCorte}` })
  }

  const acimaLimite = d.lancamentos.filter((l) => l.status === 'enviado' && precisaDiretoria(d, l))
  if (acimaLimite.length) {
    const obraIds = [...new Set(acimaLimite.map((l) => d.contratos.find((c) => c.id === l.contratoId)!.obraId))]
    t.push({ icone: ShieldAlert, cor: 'vermelho', categoria: 'pagamentos', obraIds, texto: acimaLimite.length === 1 ? '1 lançamento precisa do ok da diretoria' : `${acimaLimite.length} lançamentos precisam do ok da diretoria`, detalhe: `Acima de ${dinheiro(d.config.limiteDiretoria)}`, para: `/construtoras/${acimaLimite[0].contratoId}` })
  }

  const diaristas = d.funcionarios.filter((f) => f.tipo === 'diarista' && f.ativo).map((f) => apuracao(d, f.id, s0)).filter((a) => !a.pagamento && a.liquido > 0)
  if (diaristas.length)
    t.push({
      icone: Wallet,
      cor: 'teal',
      categoria: 'pagamentos',
      obraIds: [...new Set(diaristas.map((a) => a.funcionario.obraId))],
      texto: `Pagar as diárias da semana: ${diaristas.length} diaristas`,
      detalhe: dinheiro(diaristas.reduce((a, x) => a + x.liquido, 0)),
      para: '/apuracao',
    })

  const maquinas = d.equipamentos.filter((e) => e.ativo).map((e) => ({ e, r: resumoMaquina(d, e, hj) }))
  for (const { e, r } of maquinas.filter((x) => x.r.parada))
    t.push({ icone: Wrench, cor: 'vermelho', categoria: 'maquinas', obraIds: [e.obraId], texto: `Em manutenção: ${e.nome} (${e.identificacao})`, detalhe: r.chamado?.descricao, para: `/maquinas/${e.id}` })
  for (const { e, r } of maquinas.filter((x) => x.r.vencidas > 0))
    t.push({ icone: CalendarClock, cor: 'laranja', categoria: 'maquinas', obraIds: [e.obraId], texto: `Preventiva vencida: ${e.nome} ${e.identificacao}`, detalhe: r.pior ? r.pior.plano.nome : undefined, para: `/maquinas/${e.id}` })
  for (const { e, r } of maquinas)
    for (const x of r.docs.filter((x) => x.status === 'vencido' || x.status === 'vence'))
      t.push({ icone: FileWarning, cor: x.status === 'vencido' ? 'vermelho' : 'laranja', categoria: 'maquinas', obraIds: [e.obraId], texto: `${x.doc.tipo} ${x.status === 'vencido' ? 'vencido' : `vence em ${x.dias} dias`}: ${e.nome} ${e.identificacao.replace('Placa ', '')}`, para: `/maquinas/${e.id}` })
  for (const { e, r } of maquinas.filter((x) => x.r.locacaoAcabando))
    t.push({ icone: CalendarClock, cor: 'laranja', categoria: 'maquinas', obraIds: [e.obraId], texto: `Locação acaba em ${r.fimLocacao} dias: ${e.nome} ${e.identificacao}`, detalhe: e.locacao?.locadora, para: `/maquinas/${e.id}` })

  if (diaDaSemana(hj) !== 0)
    for (const o of d.obras.filter((x) => x.modalidade === 'propria' && !x.encerrada)) {
      if (!efetivoDoDia(d, o.id, hj).apontado) t.push({ icone: ClipboardCheck, cor: 'verde', categoria: 'canteiro', obraIds: [o.id], texto: `Fazer a chamada de hoje: ${o.nome}`, para: '/apontamento' })
      if (!d.rdos.some((r) => r.obraId === o.id && r.data === hj) && d.equipamentos.some((e) => e.obraId === o.id))
        t.push({ icone: FileText, cor: 'laranja', categoria: 'canteiro', obraIds: [o.id], texto: `Preencher o RDO de hoje: ${o.nome}`, para: '/rdo' })
    }

  return t
}
