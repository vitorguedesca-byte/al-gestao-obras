import type { Dados, Obra, Unidade } from '../types'

/** Obra em andamento (não encerrada). */
export const obraAtiva = (o: Obra) => !o.encerrada

/** Obras que a AL executa e que ainda estão em andamento: entram na chamada, no RDO e nos cadastros de equipe e frota. */
export const obrasPropriasAtivas = (d: Pick<Dados, 'obras'>) => d.obras.filter((o) => o.modalidade === 'propria' && obraAtiva(o))

export const UNIDADES: Unidade[] = ['m³', 'm²', 'm', 'viagens', 'un', 't']

export const SUGESTOES_TIPO_OBRA = ['Terraplanagem', 'Terraplanagem e Drenagem', 'Drenagem', 'Pavimentação', 'Contenção', 'Loteamento', 'Galpão', 'Edificação']
export const SUGESTOES_FRENTE = ['Terraplanagem', 'Drenagem', 'Pavimentação', 'Contenção', 'Estrutura', 'Alvenaria']

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
