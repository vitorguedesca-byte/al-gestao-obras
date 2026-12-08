// Modelo de dados do MVP. Datas em 'YYYY-MM-DD' (dia local) e momentos em ISO completo.

/** Perfis da equipe da AL. O que cada um faz é ajustável em Usuários → Perfis (menos o administrador, que faz tudo). */
export type PerfilInterno = 'admin' | 'financeiro' | 'diretoria' | 'engenheiro' | 'encarregado_al'
/**
 * Perfis de quem é de fora da AL. Sempre presos a uma construtora e às obras dela com a AL;
 * nunca veem equipe, máquinas, outras obras nem outras construtoras.
 *  - construtora: encarregado, só as obras liberadas para ele
 *  - construtora_resp: responsável (dono, engenheiro ou financeiro da construtora), todas as obras dela
 */
export type PerfilExterno = 'construtora' | 'construtora_resp'
export type Perfil = PerfilInterno | PerfilExterno

/** O que um perfil da AL pode abrir ou fazer. */
export type Permissao =
  | 'resumo'
  | 'construtoras'
  | 'aprovar'
  | 'aprovar_alto'
  | 'pagar'
  | 'equipe'
  | 'apuracao'
  | 'apontamento'
  | 'rdo'
  | 'maquinas'
  | 'obras'
  | 'config'
  | 'usuarios'

export interface Usuario {
  id: string
  nome: string
  cargo: string
  perfil: Perfil
  /** E-mail de acesso */
  email?: string
  telefone?: string
  construtoraId?: string
  /** Encarregado da construtora: obras (contratos) liberadas para ele */
  contratoIds?: string[]
  /** Encarregado da AL: obras em que faz a chamada e o RDO */
  obraIds?: string[]
  criadoEm?: string
  /** convite pelo qual a pessoa criou o acesso */
  conviteId?: string
  ultimoAcesso?: string
  /** acesso desativado: a pessoa não entra mais, mas o nome continua no histórico */
  desativadoEm?: string
}

/** Convite pessoal, de uso único e com validade. Quem recebe só escolhe a senha: perfil e obras vêm prontos. */
export interface Convite {
  id: string
  token: string
  nome: string
  email: string
  telefone?: string
  perfil: Perfil
  cargo: string
  construtoraId?: string
  contratoIds?: string[]
  obraIds?: string[]
  criadoEm: string
  criadoPor: string
  expiraEm: string
  aceitoEm?: string
  usuarioId?: string
  canceladoEm?: string
}

export interface Config {
  /** 0 = domingo … 6 = sábado */
  inicioSemana: number
  diaCorte: number
  horaCorte: string
  diaPagamento: number
  horasDia: number
  /** acréscimo da hora extra do diarista sobre o valor-hora da diária */
  heDiaristaPct: number
  /** lançamentos acima deste valor pedem aprovação da diretoria */
  limiteDiretoria: number
}

export interface Obra {
  id: string
  nome: string
  tipoObra: string
  local: string
  modalidade: 'propria' | 'contratada'
  inicio: string
  frentes: string[]
  /** data em que a obra foi encerrada */
  encerrada?: string
}

export type Unidade = 'm³' | 'm²' | 'm' | 'viagens' | 'un' | 't'

export interface ServicoObra {
  id: string
  obraId: string
  frente: string
  nome: string
  unidade: Unidade
  previsto: number
  /** quantidade executada antes de a obra entrar no sistema */
  executadoAntes: number
}

export interface Construtora {
  id: string
  nome: string
  cnpj: string
  pix: string
}

export interface Contrato {
  id: string
  construtoraId: string
  obraId: string
  descricao: string
  modalidade: 'empreitada' | 'administracao'
  valor: number
  retencaoPct: number
}

export type TipoLancamento = 'mao_de_obra' | 'material' | 'servico' | 'equipamento' | 'outros'
export type StatusLancamento = 'rascunho' | 'enviado' | 'aprovado' | 'ajuste' | 'recusado' | 'pago'

export interface Anexo {
  id: string
  nome: string
  tipo: 'imagem' | 'pdf' | 'outro'
  dataUrl?: string
}

export interface Evento {
  em: string
  por: string
  acao: string
}

export interface Comentario {
  id: string
  em: string
  por: string
  lado: 'al' | 'construtora'
  texto: string
}

export interface Lancamento {
  id: string
  contratoId: string
  /** início da semana de fechamento a que o lançamento pertence */
  semana: string
  data: string
  tipo: TipoLancamento
  descricao: string
  valor: number
  status: StatusLancamento
  motivo?: string
  anexos: Anexo[]
  comentarios: Comentario[]
  historico: Evento[]
  pagamentoId?: string
}

export interface Fechamento {
  id: string
  contratoId: string
  semana: string
  fechadoEm: string
  fechadoPor: string
}

export interface Pagamento {
  id: string
  contratoId: string
  data: string
  bruto: number
  retido: number
  liquido: number
  lancamentoIds: string[]
  comprovante?: Anexo
  obs?: string
  registradoPor: string
}

export interface Funcionario {
  id: string
  nome: string
  tipo: 'clt' | 'diarista'
  funcao: string
  diaria?: number
  salario?: number
  obraId: string
  telefone?: string
  pix?: string
  ativo: boolean
}

export type Presenca = 'presente' | 'meia' | 'falta'

export interface Apontamento {
  id: string
  funcionarioId: string
  obraId: string
  data: string
  presenca: Presenca
  horasExtras: number
}

export interface Vale {
  id: string
  funcionarioId: string
  data: string
  valor: number
  descricao: string
}

export interface PagamentoEquipe {
  id: string
  funcionarioId: string
  semana: string
  valor: number
  pagoEm: string
}

export type Medidor = 'h' | 'km'

export interface Locacao {
  locadora: string
  valor: number
  periodo: 'dia' | 'mes'
  fim: string
}

export interface Equipamento {
  id: string
  nome: string
  tipo: string
  identificacao: string
  propriedade: 'proprio' | 'locado'
  obraId: string
  /** horímetro (máquinas) ou odômetro (caminhões) */
  medidor: Medidor
  ano?: number
  locacao?: Locacao
  operadorIds: string[]
  ativo: boolean
}

export interface Leitura {
  id: string
  equipamentoId: string
  data: string
  valor: number
  origem: 'rdo' | 'manual' | 'manutencao'
}

export interface PlanoManutencao {
  id: string
  equipamentoId: string
  nome: string
  intervalo: number
  unidade: Medidor | 'dias'
  ultimaData: string
  ultimaLeitura: number
}

export interface Manutencao {
  id: string
  equipamentoId: string
  tipo: 'preventiva' | 'corretiva'
  planoIds: string[]
  abertaEm: string
  concluidaEm?: string
  leitura?: number
  descricao: string
  solucao?: string
  responsavel?: string
  custo?: number
  /** máquina fica parada até o chamado ser concluído */
  parada: boolean
  anexos: Anexo[]
}

export interface DocumentoEquip {
  id: string
  equipamentoId: string
  tipo: string
  descricao?: string
  vencimento?: string
  anexo?: Anexo
}

export type Tempo = 'sol' | 'nublado' | 'chuva'
export interface TurnoClima {
  tempo: Tempo
  praticavel: boolean
}

export interface RdoFrota {
  equipamentoId: string
  status: 'operando' | 'parado' | 'manutencao'
  horas: number
  diesel: number
  /** leitura do horímetro/odômetro no fim do dia */
  leituraFinal?: number
}

export interface Rdo {
  id: string
  numero: number
  obraId: string
  data: string
  responsavel: string
  clima: { manha: TurnoClima; tarde: TurnoClima }
  producao: Record<string, number>
  frota: RdoFrota[]
  ocorrencias: string
  observacoes: string
  status: 'rascunho' | 'concluido'
}

export interface Dados {
  config: Config
  usuarios: Usuario[]
  convites: Convite[]
  /** o que cada perfil da AL pode fazer (o administrador sempre pode tudo) */
  permissoes: Record<Exclude<PerfilInterno, 'admin'>, Permissao[]>
  obras: Obra[]
  servicos: ServicoObra[]
  construtoras: Construtora[]
  contratos: Contrato[]
  lancamentos: Lancamento[]
  fechamentos: Fechamento[]
  pagamentos: Pagamento[]
  funcionarios: Funcionario[]
  apontamentos: Apontamento[]
  vales: Vale[]
  pagamentosEquipe: PagamentoEquipe[]
  equipamentos: Equipamento[]
  leituras: Leitura[]
  planos: PlanoManutencao[]
  manutencoes: Manutencao[]
  documentos: DocumentoEquip[]
  rdos: Rdo[]
}
