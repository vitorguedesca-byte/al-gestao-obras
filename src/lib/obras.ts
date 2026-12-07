import type { Contrato, Dados, Obra, Unidade, Usuario } from '../types'

/** Obra em andamento (não encerrada). */
export const obraAtiva = (o: Obra) => !o.encerrada

/** Obras que a AL executa e que ainda estão em andamento: entram na chamada, no RDO e nos cadastros de equipe e frota. */
export const obrasPropriasAtivas = (d: Pick<Dados, 'obras'>) => d.obras.filter((o) => o.modalidade === 'propria' && obraAtiva(o))

export const UNIDADES: Unidade[] = ['m³', 'm²', 'm', 'viagens', 'un', 't']

export const SUGESTOES_TIPO_OBRA = ['Terraplanagem', 'Terraplanagem e Drenagem', 'Drenagem', 'Pavimentação', 'Contenção', 'Loteamento', 'Galpão', 'Edificação']
export const SUGESTOES_FRENTE = ['Terraplanagem', 'Drenagem', 'Pavimentação', 'Contenção', 'Estrutura', 'Alvenaria']

/**
 * Contrato que o usuário da construtora enxerga: o da obra a que o acesso foi dado
 * ou, nos acessos antigos sem obra definida, o primeiro contrato da construtora.
 */
export function contratoDoUsuario(contratos: Contrato[], u?: Usuario) {
  if (!u || u.perfil !== 'construtora') return undefined
  return contratos.find((c) => c.id === u.contratoId) ?? contratos.find((c) => c.construtoraId === u.construtoraId)
}

export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
