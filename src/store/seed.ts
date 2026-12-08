// Dados de demonstração, gerados em relação à data de hoje para a demo sempre parecer atual.
// Nomes, empresas, CNPJs e placas são fictícios.
import type {
  Anexo,
  Apontamento,
  Config,
  Dados,
  DocumentoEquip,
  Equipamento,
  Evento,
  Fechamento,
  Funcionario,
  Lancamento,
  Leitura,
  Manutencao,
  Pagamento,
  PagamentoEquipe,
  PlanoManutencao,
  Rdo,
  StatusLancamento,
  TipoLancamento,
} from '../types'
import { deISO, diaDaSemana, diaPagamento, inicioSemana, momentoCorte, somarDias, toISO } from '../lib/datas'
import { PERMISSOES_PADRAO, tokenConvite } from '../lib/acesso'

export const CONFIG_PADRAO: Config = {
  inicioSemana: 6,
  diaCorte: 4,
  horaCorte: '18:00',
  diaPagamento: 5,
  horasDia: 8,
  heDiaristaPct: 50,
  limiteDiretoria: 15000,
}

function gerador(semente: number) {
  let s = semente
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function momento(iso: string, hora: string): string {
  const d = deISO(iso)
  const [h, m] = hora.split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

const ESCRITORIO = 'Escritório AL'

/** E-mails de acesso dos usuários de exemplo (domínio .demo, que não existe de verdade). */
export const EMAILS_DEMO: Record<string, string> = {
  'u-escritorio': 'escritorio@al.demo',
  'u-helena': 'helena@al.demo',
  'u-fernando': 'fernando@al.demo',
  'u-camila': 'camila@al.demo',
  'u-marcos': 'marcos@al.demo',
  'u-jose': 'jose@al.demo',
  'u-ricardo': 'ricardo@horizonte.demo',
  'u-paulo': 'paulo@horizonte.demo',
  'u-juliana': 'juliana@pedraforte.demo',
}

/** Perfis que aparecem como atalho na tela de entrada (os outros entram pelo e-mail). */
export const ATALHOS_DEMO = ['u-escritorio', 'u-helena', 'u-fernando', 'u-marcos', 'u-ricardo', 'u-paulo']

export function criarDadosDemo(agora = new Date()): Dados {
  const cfg = { ...CONFIG_PADRAO }
  const r = gerador(20261204)
  const hj = toISO(agora)
  const s0 = inicioSemana(hj, cfg)
  const passadas = [-6, -5, -4, -3, -2, -1].map((k) => somarDias(s0, 7 * k))
  const ateHoje = (iso: string) => (iso > hj ? hj : iso)

  // ---------- Cadastros ----------
  const ha = (dias: number, hora: string) => momento(somarDias(hj, -dias), hora)
  const em = (id: string) => EMAILS_DEMO[id]
  const usuarios: Dados['usuarios'] = [
    { id: 'u-escritorio', nome: ESCRITORIO, cargo: 'Administrativo e financeiro', perfil: 'admin', email: em('u-escritorio'), criadoEm: ha(150, '09:00'), ultimoAcesso: ha(0, '07:40') },
    { id: 'u-helena', nome: 'Helena Duarte', cargo: 'Diretora', perfil: 'diretoria', email: em('u-helena'), criadoEm: ha(150, '09:10'), ultimoAcesso: ha(2, '18:05') },
    { id: 'u-fernando', nome: 'Fernando Costa', cargo: 'Engenheiro civil · AL', perfil: 'engenheiro', email: em('u-fernando'), criadoEm: ha(120, '10:30'), ultimoAcesso: ha(1, '16:22') },
    { id: 'u-camila', nome: 'Camila Souza', cargo: 'Financeiro · AL', perfil: 'financeiro', email: em('u-camila'), criadoEm: ha(120, '10:35'), ultimoAcesso: ha(1, '11:48') },
    { id: 'u-marcos', nome: 'Marcos Silva', cargo: 'Encarregado de obra · AL', perfil: 'encarregado_al', obraIds: ['o-palmeiras', 'o-central'], email: em('u-marcos'), criadoEm: ha(120, '11:00'), ultimoAcesso: ha(0, '06:55') },
    { id: 'u-jose', nome: 'José Ferreira', cargo: 'Encarregado de obra · AL', perfil: 'encarregado_al', obraIds: [], email: em('u-jose'), criadoEm: ha(110, '08:00'), ultimoAcesso: ha(24, '17:10'), desativadoEm: ha(21, '09:30') },
    { id: 'u-ricardo', nome: 'Ricardo Lima', cargo: 'Encarregado · Construtora Horizonte', perfil: 'construtora', construtoraId: 'c-horizonte', contratoIds: ['k-galpao'], email: em('u-ricardo'), criadoEm: ha(90, '14:00'), ultimoAcesso: ha(0, '07:15') },
    { id: 'u-paulo', nome: 'Paulo Mendes', cargo: 'Sócio · Construtora Horizonte', perfil: 'construtora_resp', construtoraId: 'c-horizonte', email: em('u-paulo'), criadoEm: ha(10, '19:42'), conviteId: 'cv-paulo', ultimoAcesso: ha(3, '20:10') },
    { id: 'u-juliana', nome: 'Juliana Prado', cargo: 'Encarregada · Pedra Forte Engenharia', perfil: 'construtora', construtoraId: 'c-pedraforte', contratoIds: ['k-belavista'], email: em('u-juliana'), criadoEm: ha(150, '15:00'), ultimoAcesso: ha(1, '17:30') },
  ]

  // Um convite já usado, um esperando resposta e um que venceu sem ser aberto.
  const convites: Dados['convites'] = [
    { id: 'cv-paulo', token: tokenConvite(), nome: 'Paulo Mendes', email: em('u-paulo'), perfil: 'construtora_resp', cargo: 'Sócio · Construtora Horizonte', construtoraId: 'c-horizonte', criadoEm: ha(12, '10:05'), criadoPor: ESCRITORIO, expiraEm: ha(5, '10:05'), aceitoEm: ha(10, '19:42'), usuarioId: 'u-paulo' },
    { id: 'cv-carlos', token: tokenConvite(), nome: 'Carlos Nunes', email: 'carlos.nunes@al.demo', telefone: '(11) 98888-1234', perfil: 'encarregado_al', cargo: 'Encarregado de obra · AL', obraIds: ['o-central'], criadoEm: ha(2, '08:30'), criadoPor: ESCRITORIO, expiraEm: momento(somarDias(hj, 5), '08:30') },
    { id: 'cv-sergio', token: tokenConvite(), nome: 'Sérgio Prado', email: 'sergio@pedraforte.demo', perfil: 'construtora_resp', cargo: 'Sócio · Pedra Forte Engenharia', construtoraId: 'c-pedraforte', criadoEm: ha(12, '15:20'), criadoPor: ESCRITORIO, expiraEm: ha(5, '15:20') },
  ]

  const obras: Dados['obras'] = [
    { id: 'o-palmeiras', nome: 'Loteamento Jardim das Palmeiras', tipoObra: 'Terraplanagem e Drenagem', local: 'Zona Leste', modalidade: 'propria', inicio: somarDias(s0, -120), frentes: ['Terraplanagem', 'Drenagem'] },
    { id: 'o-central', nome: 'Drenagem Av. Central', tipoObra: 'Drenagem pluvial', local: 'Centro', modalidade: 'propria', inicio: somarDias(s0, -45), frentes: ['Drenagem'] },
    { id: 'o-galpao', nome: 'Galpão Logístico Distrito Industrial', tipoObra: 'Galpão pré-moldado', local: 'Distrito Industrial', modalidade: 'contratada', inicio: somarDias(s0, -90), frentes: [] },
    { id: 'o-belavista', nome: 'Residencial Bela Vista · Bloco A', tipoObra: 'Edificação', local: 'Bairro Bela Vista', modalidade: 'contratada', inicio: somarDias(s0, -150), frentes: [] },
  ]

  const servicos: Dados['servicos'] = [
    { id: 's-corte', obraId: 'o-palmeiras', frente: 'Terraplanagem', nome: 'Corte e escavação', unidade: 'm³', previsto: 60000, executadoAntes: 34100 },
    { id: 's-aterro', obraId: 'o-palmeiras', frente: 'Terraplanagem', nome: 'Aterro compactado', unidade: 'm³', previsto: 48000, executadoAntes: 26800 },
    { id: 's-transp', obraId: 'o-palmeiras', frente: 'Terraplanagem', nome: 'Transporte de material', unidade: 'viagens', previsto: 4200, executadoAntes: 3030 },
    { id: 's-dren', obraId: 'o-palmeiras', frente: 'Drenagem', nome: 'Rede de drenagem', unidade: 'm', previsto: 2400, executadoAntes: 1210 },
    { id: 's-bocas', obraId: 'o-palmeiras', frente: 'Drenagem', nome: 'Bocas de lobo', unidade: 'un', previsto: 64, executadoAntes: 22 },
    { id: 's-c-dren', obraId: 'o-central', frente: 'Drenagem', nome: 'Rede de drenagem', unidade: 'm', previsto: 900, executadoAntes: 330 },
    { id: 's-c-pv', obraId: 'o-central', frente: 'Drenagem', nome: 'Poços de visita', unidade: 'un', previsto: 18, executadoAntes: 7 },
  ]

  const construtoras: Dados['construtoras'] = [
    { id: 'c-horizonte', nome: 'Construtora Horizonte Ltda', cnpj: '12.345.678/0001-90', pix: 'CNPJ 12.345.678/0001-90' },
    { id: 'c-pedraforte', nome: 'Pedra Forte Engenharia', cnpj: '98.765.432/0001-10', pix: 'CNPJ 98.765.432/0001-10' },
  ]

  const contratos: Dados['contratos'] = [
    { id: 'k-galpao', construtoraId: 'c-horizonte', obraId: 'o-galpao', descricao: 'Execução do galpão: AL reembolsa os gastos da semana', modalidade: 'administracao', valor: 1250000, retencaoPct: 0 },
    { id: 'k-belavista', construtoraId: 'c-pedraforte', obraId: 'o-belavista', descricao: 'Estrutura e alvenaria do Bloco A: pagamento por serviço medido', modalidade: 'empreitada', valor: 680000, retencaoPct: 5 },
  ]

  // ---------- Lançamentos das construtoras ----------
  type Modelo = [TipoLancamento, string, number, string?]
  const modelosHorizonte: Modelo[] = [
    ['mao_de_obra', 'Diárias equipe de montagem (8 montadores × 5 dias)', 9200, 'lista-presenca-montagem.pdf'],
    ['mao_de_obra', 'Diárias serventes (6 × 5 dias)', 4500, 'lista-presenca-serventes.pdf'],
    ['material', 'Cimento CP-II 50 kg (140 sacos)', 5390, 'nf-cimento.jpg'],
    ['material', 'Areia média lavada (3 cargas)', 4350, 'nf-areia.jpg'],
    ['equipamento', 'Locação de guindaste 30 t (2 diárias)', 7600, 'contrato-locacao-guindaste.pdf'],
    ['outros', 'Caçambas de entulho (4 unidades)', 1280, 'recibo-cacambas.jpg'],
    ['material', 'Parafusos e chumbadores para pilares', 2870, 'nf-fixacao.jpg'],
  ]
  const modelosPedra: Modelo[] = [
    ['servico', 'Medição: alvenaria de vedação (180 m² × R$ 68,00)', 12240, 'fotos-alvenaria.jpg'],
    ['servico', 'Medição: laje maciça (95 m² × R$ 145,00)', 13775, 'fotos-laje.jpg'],
    ['servico', 'Medição: chapisco e emboço externo (220 m² × R$ 42,00)', 9240, 'fotos-emboco.jpg'],
    ['mao_de_obra', 'Hora extra autorizada: concretagem noturna', 1850, 'autorizacao-he.pdf'],
  ]
  const autor: Record<string, string> = { 'k-galpao': 'Ricardo Lima', 'k-belavista': 'Juliana Prado' }

  const lancamentos: Lancamento[] = []
  const fechamentos: Fechamento[] = []
  const pagamentos: Pagamento[] = []
  let seq = 0
  const anexoDe = (nome?: string): Anexo[] =>
    nome ? [{ id: `a${++seq}`, nome, tipo: nome.endsWith('.pdf') ? 'pdf' : 'imagem' }] : []

  function lancar(contratoId: string, semana: string, m: Modelo, dia: number, status: StatusLancamento): Lancamento {
    const data = ateHoje(somarDias(semana, dia))
    const historico: Evento[] = [{ em: momento(data, `${8 + (seq % 9)}:${10 + (seq % 40)}`), por: autor[contratoId], acao: 'Criou o lançamento' }]
    const l: Lancamento = {
      id: `l${++seq}`,
      contratoId,
      semana,
      data,
      tipo: m[0],
      descricao: m[1],
      valor: m[2],
      status,
      anexos: anexoDe(m[3]),
      comentarios: [],
      historico,
    }
    lancamentos.push(l)
    return l
  }

  function fechar(contratoId: string, semana: string, em: string) {
    fechamentos.push({ id: `f${++seq}`, contratoId, semana, fechadoEm: em, fechadoPor: autor[contratoId] })
    for (const l of lancamentos.filter((x) => x.contratoId === contratoId && x.semana === semana)) {
      l.historico.push({ em, por: autor[contratoId], acao: 'Enviou na semana fechada' })
    }
  }

  function pagar(contratoId: string, semana: string, ls: Lancamento[]) {
    const contrato = contratos.find((c) => c.id === contratoId)!
    const data = diaPagamento(semana, cfg)
    const bruto = ls.reduce((a, l) => a + l.valor, 0)
    const retido = Math.round(bruto * contrato.retencaoPct) / 100
    const p: Pagamento = {
      id: `p${++seq}`,
      contratoId,
      data,
      bruto,
      retido,
      liquido: bruto - retido,
      lancamentoIds: ls.map((l) => l.id),
      comprovante: { id: `a${++seq}`, nome: `comprovante-pix-${data}.pdf`, tipo: 'pdf' },
      registradoPor: ESCRITORIO,
    }
    pagamentos.push(p)
    for (const l of ls) {
      l.status = 'pago'
      l.pagamentoId = p.id
      l.historico.push({ em: momento(data, '10:20'), por: ESCRITORIO, acao: 'Aprovou' })
      l.historico.push({ em: momento(data, '15:40'), por: ESCRITORIO, acao: 'Registrou o pagamento' })
    }
  }

  passadas.forEach((semana, i) => {
    const h = modelosHorizonte.filter((_, k) => (k + i) % 5 !== 4).map((m, k) => lancar('k-galpao', semana, m, k % 5, 'enviado'))
    fechar('k-galpao', semana, momento(somarDias(semana, 5), '16:45'))
    pagar('k-galpao', semana, h)
    const p = modelosPedra.filter((_, k) => k !== (i + 3) % 4).map((m, k) => lancar('k-belavista', semana, m, 1 + k, 'enviado'))
    fechar('k-belavista', semana, momento(somarDias(semana, 5), '17:30'))
    pagar('k-belavista', semana, p)
  })

  // Semana atual: a Horizonte já fechou e está em análise; a Pedra Forte ainda está lançando.
  const corte0 = momentoCorte(s0, cfg)
  const fechouEm = new Date(Math.min(agora.getTime() - 3 * 3600_000, corte0.getTime() - 2 * 3600_000)).toISOString()
  const h0: [Modelo, StatusLancamento][] = [
    [modelosHorizonte[0], 'aprovado'],
    [modelosHorizonte[1], 'aprovado'],
    [modelosHorizonte[2], 'ajuste'],
    [['equipamento', 'Locação de guindaste 30 t (4 diárias)', 15200, 'contrato-locacao-guindaste.pdf'], 'enviado'],
    [modelosHorizonte[3], 'enviado'],
    [modelosHorizonte[5], 'enviado'],
  ]
  const atuaisH = h0.map(([m], k) => lancar('k-galpao', s0, m, k % 5, 'enviado'))
  fechar('k-galpao', s0, fechouEm)
  atuaisH.forEach((l, k) => {
    const st = h0[k][1]
    if (st === 'aprovado') {
      l.status = 'aprovado'
      l.historico.push({ em: fechouEm, por: ESCRITORIO, acao: 'Aprovou' })
    }
    if (st === 'ajuste') {
      l.status = 'ajuste'
      l.anexos = []
      l.motivo = 'Faltou a foto da nota fiscal do cimento.'
      l.historico.push({ em: fechouEm, por: ESCRITORIO, acao: 'Pediu ajuste: faltou a foto da nota fiscal do cimento.' })
      l.comentarios.push({ id: `c${++seq}`, em: fechouEm, por: ESCRITORIO, lado: 'al', texto: 'Ricardo, pode anexar a nota do cimento? Assim que chegar eu aprovo e entra no pagamento de sexta.' })
    }
  })
  lancar('k-belavista', s0, ['servico', 'Medição: alvenaria de vedação 3º pavimento (160 m² × R$ 68,00)', 10880, 'fotos-alvenaria-3pav.jpg'], 1, 'rascunho')
  lancar('k-belavista', s0, ['servico', 'Medição: contrapiso (120 m² × R$ 38,00)', 4560, 'fotos-contrapiso.jpg'], 2, 'rascunho')

  // ---------- Equipe própria ----------
  type ModeloFunc = [string, Funcionario['tipo'], string, number, string]
  const equipe: ModeloFunc[] = [
    ['Marcos Silva', 'clt', 'Encarregado de obra', 5800, 'o-palmeiras'],
    ['João Pereira', 'clt', 'Operador de escavadeira', 3800, 'o-palmeiras'],
    ['Antônio Santos', 'clt', 'Operador de escavadeira', 3800, 'o-palmeiras'],
    ['Francisco Oliveira', 'clt', 'Operador de motoniveladora', 3900, 'o-palmeiras'],
    ['Carlos Souza', 'clt', 'Operador de rolo compactador', 3500, 'o-palmeiras'],
    ['Paulo Rodrigues', 'clt', 'Operador de pá carregadeira', 3600, 'o-palmeiras'],
    ['Pedro Alves', 'clt', 'Operador de retroescavadeira', 3500, 'o-palmeiras'],
    ['Lucas Ferreira', 'clt', 'Motorista de caminhão', 3200, 'o-palmeiras'],
    ['Luiz Gomes', 'clt', 'Motorista de caminhão', 3200, 'o-palmeiras'],
    ['Gabriel Ribeiro', 'clt', 'Motorista de caminhão', 3200, 'o-palmeiras'],
    ['Rafael Carvalho', 'clt', 'Apontador', 2600, 'o-palmeiras'],
    ['Daniel Martins', 'diarista', 'Pedreiro', 220, 'o-palmeiras'],
    ['José Araújo', 'diarista', 'Pedreiro', 220, 'o-palmeiras'],
    ['Sebastião Rocha', 'diarista', 'Servente', 150, 'o-palmeiras'],
    ['Raimundo Dias', 'diarista', 'Servente', 150, 'o-palmeiras'],
    ['Valdir Nunes', 'diarista', 'Servente', 150, 'o-palmeiras'],
    ['Edson Barbosa', 'diarista', 'Servente', 150, 'o-palmeiras'],
    ['Cícero Lopes', 'diarista', 'Ajudante de drenagem', 160, 'o-palmeiras'],
    ['Adriano Moreira', 'diarista', 'Auxiliar de topografia', 170, 'o-palmeiras'],
    ['Rogério Cardoso', 'clt', 'Operador de retroescavadeira', 3500, 'o-central'],
    ['Fábio Teixeira', 'diarista', 'Pedreiro', 220, 'o-central'],
    ['Wellington Costa', 'diarista', 'Pedreiro', 220, 'o-central'],
    ['Josué Freitas', 'diarista', 'Servente', 150, 'o-central'],
    ['Benedito Mendes', 'diarista', 'Servente', 150, 'o-central'],
    ['Severino Lima', 'diarista', 'Servente', 150, 'o-central'],
  ]
  const funcionarios: Funcionario[] = equipe.map(([nome, tipo, funcao, valor, obraId], i) => {
    const tel = `(11) 9${String(8100 + i * 37).padStart(4, '0')}-${String(1200 + i * 113).slice(-4)}`
    return {
      id: `fn${i + 1}`,
      nome,
      tipo,
      funcao,
      ...(tipo === 'clt' ? { salario: valor } : { diaria: valor }),
      obraId,
      telefone: tel,
      pix: tel,
      ativo: true,
    }
  })

  // Apontamentos de 3 semanas atrás até ontem: a chamada de hoje fica para a demonstração.
  const apontamentos: Apontamento[] = []
  for (let dia = passadas[0]; dia < hj; dia = somarDias(dia, 1)) {
    const dow = diaDaSemana(dia)
    if (dow === 0) continue
    for (const f of funcionarios) {
      const sorteio = r()
      let presenca: Apontamento['presenca'] | null
      if (dow === 6) presenca = sorteio < 0.45 ? 'meia' : null
      else presenca = sorteio < 0.06 ? 'falta' : sorteio < 0.1 ? 'meia' : 'presente'
      if (!presenca) continue
      const operaMaquina = /Operador|Motorista/.test(f.funcao)
      const horasExtras = presenca === 'presente' && operaMaquina && r() < 0.3 ? 1 + Math.floor(r() * 2) : 0
      apontamentos.push({ id: `ap${++seq}`, funcionarioId: f.id, obraId: f.obraId, data: dia, presenca, horasExtras })
    }
  }

  const vales = [
    { id: 'v1', funcionarioId: 'fn15', data: ateHoje(somarDias(s0, 3)), valor: 100, descricao: 'Vale (adiantamento)' },
  ]

  const pagamentosEquipe: PagamentoEquipe[] = []
  for (const semana of passadas) {
    for (const f of funcionarios.filter((x) => x.tipo === 'diarista')) {
      const dias = Array.from({ length: 7 }, (_, i) => somarDias(semana, i))
      const total = apontamentos
        .filter((a) => a.funcionarioId === f.id && dias.includes(a.data))
        .reduce((a, x) => a + (x.presenca === 'presente' ? 1 : x.presenca === 'meia' ? 0.5 : 0), 0)
      if (total > 0) pagamentosEquipe.push({ id: `pe${++seq}`, funcionarioId: f.id, semana, valor: total * (f.diaria ?? 0), pagoEm: momento(diaPagamento(semana, cfg), '16:00') })
    }
  }

  // ---------- Frota ----------
  type ModeloEquip = [string, string, string, string, Equipamento['propriedade'], string, Equipamento['medidor'], number, string]
  const frotaBase: ModeloEquip[] = [
    ['e1', 'Escavadeira hidráulica', 'Escavadeira', 'CAT 320 · série 3K21', 'proprio', 'o-palmeiras', 'h', 2018, 'fn2'],
    ['e2', 'Escavadeira hidráulica', 'Escavadeira', 'Komatsu PC200', 'locado', 'o-palmeiras', 'h', 2020, 'fn3'],
    ['e3', 'Motoniveladora', 'Motoniveladora', 'CAT 120K', 'proprio', 'o-palmeiras', 'h', 2016, 'fn4'],
    ['e4', 'Rolo compactador', 'Rolo compactador', 'Dynapac CA250', 'proprio', 'o-palmeiras', 'h', 2019, 'fn5'],
    ['e5', 'Pá carregadeira', 'Pá carregadeira', 'Volvo L60', 'locado', 'o-palmeiras', 'h', 2021, 'fn6'],
    ['e6', 'Retroescavadeira', 'Retroescavadeira', 'JCB 3CX', 'proprio', 'o-palmeiras', 'h', 2017, 'fn7'],
    ['e7', 'Caminhão basculante', 'Caminhão', 'Placa RTA-2B41', 'proprio', 'o-palmeiras', 'km', 2015, 'fn8'],
    ['e8', 'Caminhão basculante', 'Caminhão', 'Placa RTA-3C52', 'proprio', 'o-palmeiras', 'km', 2019, 'fn9'],
    ['e9', 'Caminhão basculante', 'Caminhão', 'Placa RTA-5D63', 'proprio', 'o-palmeiras', 'km', 2014, 'fn10'],
    ['e10', 'Retroescavadeira', 'Retroescavadeira', 'Case 580N', 'proprio', 'o-central', 'h', 2016, 'fn20'],
    ['e11', 'Caminhão basculante', 'Caminhão', 'Placa RTA-8E74', 'proprio', 'o-central', 'km', 2018, ''],
  ]
  const locacoes: Record<string, Equipamento['locacao']> = {
    e2: { locadora: 'Terra Máquinas Locação', valor: 28500, periodo: 'mes', fim: somarDias(hj, 40) },
    e5: { locadora: 'Terra Máquinas Locação', valor: 19800, periodo: 'mes', fim: somarDias(hj, 5) },
  }
  const equipamentos: Equipamento[] = frotaBase.map(([id, nome, tipo, identificacao, propriedade, obraId, medidor, ano, operador]) => ({
    id,
    nome,
    tipo,
    identificacao,
    propriedade,
    obraId,
    medidor,
    ano,
    locacao: locacoes[id],
    operadorIds: operador ? [operador] : [],
    ativo: true,
  }))
  const leituraInicial: Record<string, number> = { e1: 8412, e2: 5230, e3: 6980, e4: 4115, e5: 3760, e6: 7240, e7: 182400, e8: 167950, e9: 201330, e10: 9870, e11: 143200 }
  const corrente = { ...leituraInicial }
  const dieselBase: Record<string, number> = { e1: 140, e2: 140, e3: 110, e4: 70, e5: 90, e6: 60, e7: 80, e8: 80, e9: 80 }

  // ---------- RDOs dos últimos 15 dias úteis da obra Palmeiras ----------
  const diasRdo: string[] = []
  for (let dia = somarDias(hj, -1); diasRdo.length < 15; dia = somarDias(dia, -1)) {
    if (diaDaSemana(dia) !== 0 && diaDaSemana(dia) !== 6) diasRdo.unshift(dia)
  }
  const iChuva = diasRdo.length - 3
  const iQuebra = diasRdo.length - 2
  const OCORRENCIAS_ANTIGAS: Record<number, string> = {
    1: 'Topografia conferiu os greides do trecho 3.',
    4: 'Chuva fraca pela manhã; serviço liberado às 9h.',
    7: 'Entrega de 8 tubos de concreto DN 600.',
    9: 'Visita do engenheiro responsável para vistoria da drenagem.',
  }
  const ocorrencias = [
    'Visita da fiscalização da prefeitura às 10h, sem apontamentos.',
    '',
    'Chuva forte a partir das 14h30 paralisou a compactação do aterro.',
    'Pá carregadeira parada 3 h aguardando mecânico (mangueira hidráulica).',
    'Recebidos 12 tubos de concreto DN 800 para a rede de drenagem.',
  ]
  const rdos: Rdo[] = diasRdo.map((data, i) => {
    const chuva = i === iChuva
    const fator = chuva ? 0.55 : 0.92 + r() * 0.16
    const frota = equipamentos
      .filter((e) => e.obraId === 'o-palmeiras')
      .map((e) => {
        const manutencao = i === iQuebra && e.id === 'e5'
        const horas = manutencao ? 5 : Math.round((chuva ? 5 : 8 + r() * 1.5) * 2) / 2
        corrente[e.id] += e.medidor === 'h' ? horas : Math.round((70 + r() * 45) * (chuva ? 0.6 : 1))
        return {
          equipamentoId: e.id,
          status: manutencao ? ('manutencao' as const) : ('operando' as const),
          horas,
          diesel: Math.round(((dieselBase[e.id] ?? 70) * horas) / 8.5 / 5) * 5,
          leituraFinal: corrente[e.id],
        }
      })
    return {
      id: `rdo${i + 1}`,
      numero: i + 1,
      obraId: 'o-palmeiras',
      data,
      responsavel: 'Marcos Silva',
      clima: {
        manha: { tempo: chuva || i % 4 === 3 ? 'nublado' : 'sol', praticavel: true },
        tarde: { tempo: chuva ? 'chuva' : 'sol', praticavel: !chuva },
      },
      producao: {
        's-corte': Math.round((1350 * fator) / 10) * 10,
        's-aterro': Math.round((1100 * fator) / 10) * 10,
        's-transp': Math.round(45 * fator),
        's-dren': Math.round(48 * fator),
        's-bocas': chuva ? 0 : 2,
      },
      frota,
      ocorrencias: i >= diasRdo.length - 5 ? ocorrencias[i - (diasRdo.length - 5)] : (OCORRENCIAS_ANTIGAS[i] ?? ''),
      observacoes: '',
      status: 'concluido',
    }
  })

  // ---------- Horímetro / odômetro ----------
  const leituras: Leitura[] = []
  for (const e of equipamentos) {
    const temRdo = e.obraId === 'o-palmeiras'
    leituras.push({ id: `le${++seq}`, equipamentoId: e.id, data: temRdo ? somarDias(diasRdo[0], -1) : somarDias(hj, -1), valor: leituraInicial[e.id], origem: 'manual' })
  }
  for (const rdo of rdos)
    for (const f of rdo.frota) leituras.push({ id: `le${++seq}`, equipamentoId: f.equipamentoId, data: rdo.data, valor: f.leituraFinal!, origem: 'rdo' })

  // ---------- Planos preventivos (situações variadas para a demonstração) ----------
  type ModeloPlano = [string, string, number, PlanoManutencao['unidade'], number]
  const modelosPlano: ModeloPlano[] = [
    ['e1', 'Troca de óleo do motor e filtros', 250, 'h', 262],
    ['e1', 'Troca dos filtros hidráulicos', 500, 'h', 262],
    ['e1', 'Revisão geral', 2000, 'h', 1262],
    ['e2', 'Troca de óleo do motor e filtros (feita pela locadora)', 250, 'h', 120],
    ['e3', 'Troca de óleo do motor e filtros', 250, 'h', 232],
    ['e3', 'Inspeção da lâmina e bordas cortantes', 500, 'h', 310],
    ['e4', 'Troca de óleo do motor e filtros', 250, 'h', 95],
    ['e4', 'Revisão do sistema vibratório', 1000, 'h', 640],
    ['e5', 'Troca de óleo do motor e filtros (feita pela locadora)', 250, 'h', 60],
    ['e6', 'Troca de óleo do motor e filtros', 250, 'h', 140],
    ['e6', 'Engraxamento geral', 50, 'h', 31],
    ['e7', 'Troca de óleo do motor', 10000, 'km', 9400],
    ['e7', 'Revisão do sistema de freios', 20000, 'km', 12500],
    ['e7', 'Recarga do extintor', 365, 'dias', 300],
    ['e8', 'Troca de óleo do motor', 10000, 'km', 4200],
    ['e8', 'Revisão do sistema de freios', 20000, 'km', 19800],
    ['e8', 'Recarga do extintor', 365, 'dias', 370],
    ['e9', 'Troca de óleo do motor', 10000, 'km', 2100],
    ['e9', 'Revisão do sistema de freios', 20000, 'km', 8000],
    ['e9', 'Recarga do extintor', 365, 'dias', 120],
    ['e10', 'Troca de óleo do motor e filtros', 250, 'h', 180],
    ['e10', 'Engraxamento geral', 50, 'h', 20],
    ['e11', 'Troca de óleo do motor', 10000, 'km', 5100],
    ['e11', 'Recarga do extintor', 365, 'dias', 200],
  ]
  const planos: PlanoManutencao[] = modelosPlano.map(([equipamentoId, nome, intervalo, unidade, usado]) => {
    const atual = corrente[equipamentoId]
    const diasAtras = unidade === 'dias' ? usado : Math.round(usado / (unidade === 'h' ? 8.5 : 95))
    return {
      id: `pl${++seq}`,
      equipamentoId,
      nome,
      intervalo,
      unidade,
      ultimaData: somarDias(hj, -diasAtras),
      ultimaLeitura: unidade === 'dias' ? Math.round(atual - (diasAtras * (equipamentos.find((e) => e.id === equipamentoId)!.medidor === 'h' ? 8.5 : 95))) : Math.round(atual - usado),
    }
  })
  const planoDe = (eid: string, nome: string) => planos.find((p) => p.equipamentoId === eid && p.nome.startsWith(nome))!

  // ---------- Manutenções feitas e chamados ----------
  const manutencoes: Manutencao[] = []
  const preventiva = (eid: string, nomes: string[], descricao: string, responsavel: string, custo: number) => {
    const ps = nomes.map((n) => planoDe(eid, n))
    manutencoes.push({ id: `mt${++seq}`, equipamentoId: eid, tipo: 'preventiva', planoIds: ps.map((p) => p.id), abertaEm: ps[0].ultimaData, concluidaEm: ps[0].ultimaData, leitura: ps[0].ultimaLeitura, descricao, responsavel, custo, parada: false, anexos: [{ id: `a${++seq}`, nome: 'nota-servico.pdf', tipo: 'pdf' }] })
  }
  preventiva('e1', ['Troca de óleo', 'Troca dos filtros hidráulicos'], 'Troca de óleo do motor, filtros de óleo e combustível e filtros hidráulicos', 'Oficina própria', 2340)
  preventiva('e3', ['Troca de óleo'], 'Troca de óleo do motor e filtros', 'Oficina própria', 1180)
  preventiva('e4', ['Troca de óleo'], 'Troca de óleo do motor e filtros', 'Oficina própria', 980)
  preventiva('e7', ['Revisão do sistema de freios'], 'Troca de lonas e regulagem dos freios', 'Auto Peças Rodovia', 3950)
  preventiva('e9', ['Troca de óleo'], 'Troca de óleo do motor e filtros', 'Auto Peças Rodovia', 890)
  manutencoes.push({
    id: `mt${++seq}`,
    equipamentoId: 'e5',
    tipo: 'corretiva',
    planoIds: [],
    abertaEm: diasRdo[iQuebra],
    concluidaEm: diasRdo[iQuebra],
    leitura: rdos[iQuebra].frota.find((f) => f.equipamentoId === 'e5')?.leituraFinal,
    descricao: 'Mangueira hidráulica do braço rompida. Máquina parou às 13h.',
    solucao: 'Mangueira substituída pelo mecânico da locadora.',
    responsavel: 'Terra Máquinas Locação',
    custo: 0,
    parada: true,
    anexos: [],
  })
  manutencoes.push({
    id: `mt${++seq}`,
    equipamentoId: 'e8',
    tipo: 'corretiva',
    planoIds: [],
    abertaEm: hj,
    leitura: corrente.e8,
    descricao: 'Vazamento de ar no sistema de freio. Caminhão parado por segurança até o conserto.',
    parada: true,
    anexos: [],
  })

  // ---------- Documentos ----------
  type ModeloDoc = [string, string, string | undefined, number | undefined, string?]
  const modelosDoc: ModeloDoc[] = [
    ['e1', 'Nota fiscal de compra', 'NF 4.512', undefined, 'nf-compra-cat320.pdf'],
    ['e1', 'Seguro', 'Apólice 77.120.334', 150, 'apolice-cat320.pdf'],
    ['e1', 'Manual do operador', undefined, undefined, 'manual-cat320.pdf'],
    ['e2', 'Contrato de locação', 'Terra Máquinas · mensal', undefined, 'contrato-pc200.pdf'],
    ['e3', 'Seguro', 'Apólice 77.120.401', 25, 'apolice-120k.pdf'],
    ['e4', 'Manual do operador', undefined, undefined, 'manual-ca250.pdf'],
    ['e5', 'Contrato de locação', 'Terra Máquinas · mensal', undefined, 'contrato-l60.pdf'],
    ['e6', 'Seguro', 'Apólice 77.120.512', 300, 'apolice-jcb.pdf'],
    ['e7', 'CRLV', `Exercício ${hj.slice(0, 4)}`, 120, 'crlv-rta2b41.pdf'],
    ['e7', 'Seguro', 'Apólice 55.900.118', 20, 'apolice-rta2b41.pdf'],
    ['e8', 'CRLV', `Exercício ${hj.slice(0, 4)}`, 120, 'crlv-rta3c52.pdf'],
    ['e8', 'Seguro', 'Apólice 55.900.119', 200, 'apolice-rta3c52.pdf'],
    ['e9', 'CRLV', `Exercício ${hj.slice(0, 4)}`, 120, 'crlv-rta5d63.pdf'],
    ['e9', 'Seguro', 'Apólice 55.900.120', -10, 'apolice-rta5d63.pdf'],
    ['e10', 'Seguro', 'Apólice 77.120.620', 60, 'apolice-case580.pdf'],
    ['e11', 'CRLV', `Exercício ${hj.slice(0, 4)}`, 120, 'crlv-rta8e74.pdf'],
    ['e11', 'Seguro', 'Apólice 55.900.121', 90, 'apolice-rta8e74.pdf'],
  ]
  const documentos: DocumentoEquip[] = modelosDoc.map(([equipamentoId, tipo, descricao, dias, arquivo]) => ({
    id: `dc${++seq}`,
    equipamentoId,
    tipo,
    descricao,
    vencimento: dias === undefined ? undefined : somarDias(hj, dias),
    anexo: arquivo ? { id: `a${++seq}`, nome: arquivo, tipo: 'pdf' } : undefined,
  }))

  return {
    config: cfg,
    usuarios,
    convites,
    permissoes: structuredClone(PERMISSOES_PADRAO),
    obras,
    servicos,
    construtoras,
    contratos,
    lancamentos,
    fechamentos,
    pagamentos,
    funcionarios,
    apontamentos,
    vales,
    pagamentosEquipe,
    equipamentos,
    leituras,
    planos,
    manutencoes,
    documentos,
    rdos,
  }
}
