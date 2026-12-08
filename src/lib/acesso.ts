import type { Contrato, Convite, Dados, Perfil, PerfilExterno, PerfilInterno, Permissao, Usuario } from '../types'
import { fmtData } from './datas'

// ---------- Perfis ----------

export interface InfoPerfil {
  nome: string
  /** nome curto para colunas e etiquetas */
  curto: string
  resumo: string
}

export const PERFIS: Record<Perfil, InfoPerfil> = {
  admin: { nome: 'Administrador', curto: 'Admin.', resumo: 'Tudo, inclusive usuários, perfis e regras do sistema.' },
  financeiro: { nome: 'Administrativo e financeiro', curto: 'Financeiro', resumo: 'Aprova os lançamentos, registra os pagamentos e faz a apuração da equipe.' },
  diretoria: { nome: 'Diretoria', curto: 'Diretoria', resumo: 'Acompanha o Resumo e aprova os lançamentos acima do limite.' },
  engenheiro: { nome: 'Engenheiro de obra', curto: 'Engenharia', resumo: 'Chamada, RDO e máquinas de todas as obras. Valida os lançamentos das construtoras.' },
  encarregado_al: { nome: 'Encarregado da AL', curto: 'Encarregado', resumo: 'Chamada, RDO e máquinas pelo celular, só nas obras dele.' },
  construtora: { nome: 'Encarregado da construtora', curto: 'Encarregado', resumo: 'Lança os gastos e fecha a semana só das obras liberadas para ele.' },
  construtora_resp: { nome: 'Responsável da construtora', curto: 'Responsável', resumo: 'Vê todas as obras da construtora com a AL: lança, fecha a semana e acompanha os pagamentos.' },
}

export const PERFIS_INTERNOS: PerfilInterno[] = ['admin', 'financeiro', 'diretoria', 'engenheiro', 'encarregado_al']
export const PERFIS_EXTERNOS: PerfilExterno[] = ['construtora', 'construtora_resp']
/** Perfis da AL cuja lista de permissões pode ser ajustada. */
export const PERFIS_AJUSTAVEIS = PERFIS_INTERNOS.filter((p): p is Exclude<PerfilInterno, 'admin'> => p !== 'admin')

export const ehExterno = (p: Perfil): p is PerfilExterno => p === 'construtora' || p === 'construtora_resp'
export const ativo = (u: Pick<Usuario, 'desativadoEm'>) => !u.desativadoEm

// ---------- Permissões ----------

export interface InfoPermissao {
  id: Permissao
  nome: string
  dica?: string
  /** só vale junto com esta outra */
  requer?: Permissao
}

export const GRUPOS_PERMISSAO: { grupo: string; itens: InfoPermissao[] }[] = [
  { grupo: 'Painel', itens: [{ id: 'resumo', nome: 'Resumo', dica: 'Números da semana, tarefas e avanço das obras.' }] },
  {
    grupo: 'Construtoras',
    itens: [
      { id: 'construtoras', nome: 'Ver contratos e lançamentos' },
      { id: 'aprovar', nome: 'Aprovar, pedir ajuste e recusar', requer: 'construtoras' },
      { id: 'aprovar_alto', nome: 'Aprovar acima do limite', dica: 'O limite fica em Configurações.', requer: 'aprovar' },
      { id: 'pagar', nome: 'Registrar pagamento', requer: 'construtoras' },
    ],
  },
  {
    grupo: 'Equipe própria',
    itens: [
      { id: 'equipe', nome: 'Cadastro da equipe', dica: 'Funcionários CLT e diaristas.' },
      { id: 'apuracao', nome: 'Apuração e pagamento da semana' },
    ],
  },
  {
    grupo: 'Canteiro',
    itens: [
      { id: 'apontamento', nome: 'Chamada diária' },
      { id: 'rdo', nome: 'RDO' },
      { id: 'maquinas', nome: 'Máquinas e manutenção' },
    ],
  },
  {
    grupo: 'Administração',
    itens: [
      { id: 'obras', nome: 'Cadastrar e editar obras' },
      { id: 'config', nome: 'Regras da semana', dica: 'Corte, pagamento e limite da diretoria.' },
      { id: 'usuarios', nome: 'Usuários, perfis e convites' },
    ],
  },
]

const INFO_PERMISSAO = new Map(GRUPOS_PERMISSAO.flatMap((g) => g.itens).map((i) => [i.id, i]))
export const TODAS_PERMISSOES = [...INFO_PERMISSAO.keys()]

/**
 * Ponto de partida, a partir do item 3 do escopo. Quem aprova e quem paga ainda depende da resposta da AL
 * (pergunta 3); por isso a tabela pode ser ajustada na tela de Perfis.
 */
export const PERMISSOES_PADRAO: Dados['permissoes'] = {
  financeiro: ['resumo', 'construtoras', 'aprovar', 'pagar', 'equipe', 'apuracao', 'obras'],
  diretoria: ['resumo', 'construtoras', 'aprovar', 'aprovar_alto', 'rdo'],
  engenheiro: ['resumo', 'construtoras', 'aprovar', 'apontamento', 'rdo', 'maquinas', 'obras'],
  encarregado_al: ['apontamento', 'rdo', 'maquinas'],
}

/** Uma permissão só vale se as que ela exige também estiverem marcadas. */
export function vale(lista: Permissao[], p: Permissao): boolean {
  if (!lista.includes(p)) return false
  const req = INFO_PERMISSAO.get(p)?.requer
  return !req || vale(lista, req)
}

export function permissoesDoPerfil(perfil: Perfil, tabela: Dados['permissoes']): Set<Permissao> {
  if (ehExterno(perfil)) return new Set()
  if (perfil === 'admin') return new Set(TODAS_PERMISSOES)
  const lista = tabela[perfil] ?? PERMISSOES_PADRAO[perfil]
  return new Set(lista.filter((p) => vale(lista, p)))
}

export const permissoesDe = (u: Usuario | undefined, tabela: Dados['permissoes']) => (u ? permissoesDoPerfil(u.perfil, tabela) : new Set<Permissao>())

/** Permissão que abre cada área (o primeiro trecho do endereço). */
const PERMISSAO_DA_ROTA: Record<string, Permissao> = {
  resumo: 'resumo',
  construtoras: 'construtoras',
  equipe: 'equipe',
  apuracao: 'apuracao',
  apontamento: 'apontamento',
  rdo: 'rdo',
  maquinas: 'maquinas',
  obras: 'obras',
  config: 'config',
  usuarios: 'usuarios',
}

/** O usuário pode abrir este endereço? Serve para esconder atalhos que levariam a uma tela fechada para ele. */
export function podeAbrir(u: Usuario | undefined, tabela: Dados['permissoes'], caminho: string): boolean {
  if (!u) return false
  const trecho = caminho.split(/[/?#]/).filter(Boolean)[0] ?? ''
  if (trecho === 'portal') return ehExterno(u.perfil)
  const p = PERMISSAO_DA_ROTA[trecho]
  return p ? permissoesDe(u, tabela).has(p) : true
}

// ---------- Alcance: que obras cada um enxerga ----------

/** O encarregado da AL só enxerga as obras atribuídas a ele; os outros perfis da AL veem todas. */
export const veTodasObras = (u: Usuario) => !ehExterno(u.perfil) && u.perfil !== 'encarregado_al'
export const veObra = (u: Usuario, obraId: string) => veTodasObras(u) || (u.perfil === 'encarregado_al' && (u.obraIds?.includes(obraId) ?? false))

/** Contratos que um usuário de construtora enxerga: os liberados para ele ou, se for o responsável, todos os da construtora. */
export function contratosDoUsuario(contratos: Contrato[], u?: Pick<Usuario, 'perfil' | 'construtoraId' | 'contratoIds'>): Contrato[] {
  if (!u || !ehExterno(u.perfil)) return []
  if (u.perfil === 'construtora_resp') return contratos.filter((c) => c.construtoraId === u.construtoraId)
  return contratos.filter((c) => u.contratoIds?.includes(c.id))
}

/** Frase curta com o alcance do acesso: "Todas as obras", "Galpão Industrial", "3 obras"… */
export function alcance(u: Pick<Usuario, 'perfil' | 'construtoraId' | 'contratoIds' | 'obraIds'>, d: Pick<Dados, 'obras' | 'contratos'>): string {
  const nomes = (ids: string[]) => {
    const lista = ids.map((id) => d.obras.find((o) => o.id === id)?.nome).filter((n): n is string => !!n)
    if (!lista.length) return 'Nenhuma obra liberada'
    return lista.length > 2 ? `${lista.length} obras` : lista.join(' e ')
  }
  if (u.perfil === 'construtora_resp') return 'Todas as obras da construtora'
  if (u.perfil === 'construtora') return nomes(contratosDoUsuario(d.contratos, u).map((c) => c.obraId))
  if (u.perfil === 'encarregado_al') return nomes(u.obraIds ?? [])
  return 'Todas as obras'
}

// ---------- Convites ----------

export const VALIDADES = [
  { dias: 3, rotulo: '3 dias' },
  { dias: 7, rotulo: '7 dias' },
  { dias: 15, rotulo: '15 dias' },
]

export type SituacaoConvite = 'pendente' | 'aceito' | 'vencido' | 'cancelado'

export function situacaoConvite(c: Convite, agora = new Date()): SituacaoConvite {
  if (c.aceitoEm) return 'aceito'
  if (c.canceladoEm) return 'cancelado'
  return new Date(c.expiraEm) < agora ? 'vencido' : 'pendente'
}

/** Código do link: 24 bytes aleatórios, impossível de adivinhar. */
export function tokenConvite(): string {
  const b = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function linkConvite(token: string): string {
  if (import.meta.env.VITE_ARTIFACT) return `${location.href.split('#')[0]}#/convite/${token}`
  const base = `${location.origin}${import.meta.env.BASE_URL}`
  // No GitHub Pages a navegação vai depois do #; no servidor normal o endereço é direto.
  return import.meta.env.VITE_PAGES ? `${base}#/convite/${token}` : `${base}convite/${token}`
}

/** Onde a pessoa vai atuar, para o texto do convite: "Construtora Horizonte · Galpão Industrial". */
export function ondeAtua(c: Pick<Convite, 'perfil' | 'construtoraId' | 'contratoIds' | 'obraIds'>, d: Pick<Dados, 'obras' | 'contratos' | 'construtoras'>): string {
  if (!ehExterno(c.perfil)) return c.perfil === 'encarregado_al' ? alcance(c, d) : ''
  const construtora = d.construtoras.find((x) => x.id === c.construtoraId)?.nome ?? ''
  return [construtora, alcance(c, d)].filter(Boolean).join(' · ')
}

export function mensagemConvite(c: Convite, d: Pick<Dados, 'obras' | 'contratos' | 'construtoras'>): string {
  const nome = c.nome.split(' ')[0]
  const onde = ondeAtua(c, d)
  const validade = fmtData(c.expiraEm.slice(0, 10))
  return (
    `Olá, ${nome}! A AL Empreendimentos liberou seu acesso ao sistema de gestão de obras como ${PERFIS[c.perfil].nome.toLowerCase()}` +
    `${onde ? ` (${onde})` : ''}.\n\nCrie sua senha por este link, válido até ${validade}:\n${linkConvite(c.token)}`
  )
}

/** Telefone só com dígitos e com o 55 do Brasil, para o link do WhatsApp. */
export function whatsapp(telefone: string | undefined, texto: string): string {
  const dig = (telefone ?? '').replace(/\D/g, '')
  const numero = dig.length >= 10 && dig.length <= 11 ? `55${dig}` : dig
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
