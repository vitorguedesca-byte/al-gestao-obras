import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Anexo, Config, Construtora, Contrato, Convite, Dados, DocumentoEquip, Equipamento, Funcionario, Lancamento, Leitura, Obra, PerfilInterno, Permissao, PlanoManutencao, Presenca, Rdo, ServicoObra, Usuario, Vale } from '../types'
import { hoje, somarDias } from '../lib/datas'
import { uid } from '../lib/formato'
import { semanaAbertaContrato } from '../lib/calculos'
import { estaParada, leituraAtual, planosPadrao } from '../lib/maquinas'
import { ativo, contratosDoUsuario, ehExterno, PERMISSOES_PADRAO, permissoesDe, situacaoConvite, tokenConvite } from '../lib/acesso'
import { criarDadosDemo, EMAILS_DEMO } from './seed'

type NovoLancamento = Pick<Lancamento, 'contratoId' | 'tipo' | 'descricao' | 'valor' | 'data' | 'anexos'>
type Decisao = 'aprovado' | 'ajuste' | 'recusado'

/** Tudo o que o cadastro de obra grava de uma vez. */
export interface CadastroObra {
  obra: Obra
  /** todos os serviços previstos da obra (substituem os atuais) */
  servicos: ServicoObra[]
  /** obra própria: encarregados da AL que fazem a chamada e o RDO dela */
  encarregadoIds: string[]
  /** obra contratada: construtora nova ou já cadastrada, e o contrato */
  construtora?: Construtora
  contrato?: Contrato
  /** obra contratada: encarregados da construtora que já têm acesso e passam a ver (ou deixam de ver) esta obra */
  encarregadoConstrutoraIds: string[]
  /** convites criados no cadastro (encarregados da AL ou da construtora) */
  novosConvites: NovoConvite[]
}

/** O que a tela informa para criar um convite; o resto (código, datas, quem convidou) o sistema preenche. */
export type NovoConvite = Pick<Convite, 'nome' | 'email' | 'telefone' | 'perfil' | 'cargo' | 'construtoraId' | 'contratoIds' | 'obraIds'> & { dias: number }

const juntar = <T extends { id: string }>(lista: T[], item: T) => (lista.some((x) => x.id === item.id) ? lista.map((x) => (x.id === item.id ? item : x)) : [...lista, item])

interface Acoes {
  usuarioId: string | null
  /** obra escolhida no portal por quem da construtora vê mais de uma */
  contratoPortalId: string | null
  entrar: (id: string) => void
  sair: () => void
  escolherContratoPortal: (id: string) => void

  criarConvite: (c: NovoConvite) => Convite
  novoLinkConvite: (id: string, dias: number) => void
  cancelarConvite: (id: string) => void
  /** cria o usuário a partir do convite e já entra com ele; devolve o erro, se houver */
  aceitarConvite: (token: string, dados: { nome: string; telefone?: string }) => Usuario | string
  salvarUsuario: (u: Usuario) => void
  desativarUsuario: (id: string) => void
  reativarUsuario: (id: string) => void
  salvarPermissoes: (perfil: Exclude<PerfilInterno, 'admin'>, lista: Permissao[]) => void
  restaurarDemo: () => void
  salvarConfig: (c: Config) => void

  salvarObra: (c: CadastroObra) => void
  encerrarObra: (id: string, data: string) => void
  reabrirObra: (id: string) => void

  criarLancamento: (l: NovoLancamento) => void
  editarLancamento: (id: string, patch: Partial<NovoLancamento>) => void
  excluirLancamento: (id: string) => void
  fecharSemana: (contratoId: string, semana: string) => void
  reenviar: (id: string) => void
  decidir: (id: string, decisao: Decisao, motivo?: string) => void
  aprovarTodos: (contratoId: string) => void
  registrarPagamento: (contratoId: string, dados: { data: string; comprovante?: Anexo; obs?: string }) => void
  comentar: (lancamentoId: string, texto: string) => void

  salvarFuncionario: (f: Funcionario) => void
  marcarPresenca: (funcionarioId: string, obraId: string, data: string, presenca: Presenca | null, horasExtras?: number) => void
  copiarDiaAnterior: (obraId: string, data: string) => number
  adicionarVale: (v: Omit<Vale, 'id'>) => void
  pagarEquipe: (funcionarioId: string, semana: string, valor: number) => void

  criarRdo: (obraId: string, data: string) => string
  salvarRdo: (rdo: Rdo) => void

  salvarEquipamento: (e: Equipamento, leituraInicial?: number) => void
  lancarLeitura: (equipamentoId: string, data: string, valor: number) => void
  salvarPlano: (p: PlanoManutencao) => void
  excluirPlano: (id: string) => void
  registrarPreventiva: (m: { equipamentoId: string; data: string; leitura: number; planoIds: string[]; descricao: string; responsavel?: string; custo?: number; anexos: Anexo[] }) => void
  abrirChamado: (m: { equipamentoId: string; data: string; descricao: string; parada: boolean; anexos: Anexo[] }) => void
  concluirChamado: (id: string, m: { data: string; solucao: string; responsavel?: string; custo?: number; anexos: Anexo[] }) => void
  salvarDocumento: (doc: DocumentoEquip) => void
  excluirDocumento: (id: string) => void
}

export type Estado = Dados & Acoes

const agoraISO = () => new Date().toISOString()

export const useStore = create<Estado>()(
  persist(
    (set, get) => {
      const quem = () => get().usuarios.find((u) => u.id === get().usuarioId)
      const nome = () => quem()?.nome ?? 'Sistema'
      const evento = (acao: string) => ({ em: agoraISO(), por: nome(), acao })
      const mudarLancamento = (id: string, f: (l: Lancamento) => Lancamento) =>
        set((s) => ({ lancamentos: s.lancamentos.map((l) => (l.id === id ? f(l) : l)) }))
      const montarConvite = ({ dias, ...c }: NovoConvite): Convite => {
        const agora = new Date()
        return { ...c, id: uid(), token: tokenConvite(), email: c.email.trim().toLowerCase(), criadoEm: agora.toISOString(), criadoPor: nome(), expiraEm: new Date(agora.getTime() + dias * 864e5).toISOString() }
      }
      const mudarUsuario = (id: string, f: (u: Usuario) => Usuario) => set((s) => ({ usuarios: s.usuarios.map((u) => (u.id === id ? f(u) : u)) }))

      return {
        ...criarDadosDemo(),
        usuarioId: null,
        contratoPortalId: null,
        entrar: (id) => set((s) => ({ usuarioId: id, contratoPortalId: null, usuarios: s.usuarios.map((u) => (u.id === id ? { ...u, ultimoAcesso: agoraISO() } : u)) })),
        sair: () => set({ usuarioId: null, contratoPortalId: null }),
        escolherContratoPortal: (id) => set({ contratoPortalId: id }),

        criarConvite: (n) => {
          const c = montarConvite(n)
          set((s) => ({ convites: [...s.convites, c] }))
          return c
        },
        novoLinkConvite: (id, dias) =>
          set((s) => ({
            convites: s.convites.map((c) => (c.id === id ? { ...c, token: tokenConvite(), canceladoEm: undefined, expiraEm: new Date(Date.now() + dias * 864e5).toISOString() } : c)),
          })),
        cancelarConvite: (id) => set((s) => ({ convites: s.convites.map((c) => (c.id === id ? { ...c, canceladoEm: agoraISO() } : c)) })),
        aceitarConvite: (token, d) => {
          const s = get()
          const c = s.convites.find((x) => x.token === token)
          if (!c || situacaoConvite(c) !== 'pendente') return 'Este convite não vale mais.'
          if (s.usuarios.some((u) => ativo(u) && u.email?.toLowerCase() === c.email)) return 'Esse e-mail já tem acesso. Entre pela tela de login.'
          const agora = agoraISO()
          // Na demonstração a senha não é guardada. No sistema de verdade ela vai direto para o serviço de login.
          const u: Usuario = {
            id: uid(),
            nome: d.nome.trim(),
            email: c.email,
            telefone: d.telefone?.trim() || c.telefone,
            cargo: c.cargo,
            perfil: c.perfil,
            construtoraId: c.construtoraId,
            contratoIds: c.perfil === 'construtora' ? c.contratoIds : undefined,
            obraIds: c.perfil === 'encarregado_al' ? c.obraIds : undefined,
            criadoEm: agora,
            conviteId: c.id,
            ultimoAcesso: agora,
          }
          set({
            usuarios: [...s.usuarios, u],
            convites: s.convites.map((x) => (x.id === c.id ? { ...x, aceitoEm: agora, usuarioId: u.id } : x)),
            usuarioId: u.id,
            contratoPortalId: null,
          })
          return u
        },
        salvarUsuario: (u) => mudarUsuario(u.id, () => u),
        desativarUsuario: (id) => mudarUsuario(id, (u) => ({ ...u, desativadoEm: agoraISO() })),
        reativarUsuario: (id) => mudarUsuario(id, (u) => ({ ...u, desativadoEm: undefined })),
        salvarPermissoes: (perfil, lista) => set((s) => ({ permissoes: { ...s.permissoes, [perfil]: lista } })),
        restaurarDemo: () => set({ ...criarDadosDemo(), usuarioId: get().usuarioId }),
        salvarConfig: (config) => set({ config }),

        salvarObra: (c) =>
          set((s) => {
            let usuarios = s.usuarios
            if (c.obra.modalidade === 'contratada' && c.contrato) {
              const k = c.contrato
              usuarios = usuarios.map((u) => {
                if (u.perfil !== 'construtora' || u.construtoraId !== k.construtoraId) return u
                const tem = u.contratoIds?.includes(k.id) ?? false
                const quer = c.encarregadoConstrutoraIds.includes(u.id)
                if (tem === quer) return u
                return { ...u, contratoIds: quer ? [...(u.contratoIds ?? []), k.id] : (u.contratoIds ?? []).filter((x) => x !== k.id) }
              })
            }
            if (c.obra.modalidade === 'propria')
              usuarios = usuarios.map((u) => {
                if (u.perfil !== 'encarregado_al') return u
                const tem = u.obraIds?.includes(c.obra.id) ?? false
                const quer = c.encarregadoIds.includes(u.id)
                if (tem === quer) return u
                return { ...u, obraIds: quer ? [...(u.obraIds ?? []), c.obra.id] : (u.obraIds ?? []).filter((x) => x !== c.obra.id) }
              })
            return {
              obras: juntar(s.obras, c.obra),
              servicos: [...s.servicos.filter((x) => x.obraId !== c.obra.id), ...c.servicos],
              construtoras: c.construtora ? juntar(s.construtoras, c.construtora) : s.construtoras,
              contratos: c.contrato ? juntar(s.contratos, c.contrato) : s.contratos,
              usuarios,
              convites: [...s.convites, ...c.novosConvites.map(montarConvite)],
            }
          }),
        encerrarObra: (id, data) => set((s) => ({ obras: s.obras.map((o) => (o.id === id ? { ...o, encerrada: data } : o)) })),
        reabrirObra: (id) => set((s) => ({ obras: s.obras.map((o) => (o.id === id ? { ...o, encerrada: undefined } : o)) })),

        criarLancamento: (n) => {
          const semana = semanaAbertaContrato(get(), n.contratoId)
          const l: Lancamento = { ...n, id: uid(), semana, status: 'rascunho', comentarios: [], historico: [evento('Criou o lançamento')] }
          set((s) => ({ lancamentos: [...s.lancamentos, l] }))
        },
        editarLancamento: (id, patch) => mudarLancamento(id, (l) => ({ ...l, ...patch, historico: [...l.historico, evento('Editou o lançamento')] })),
        excluirLancamento: (id) => set((s) => ({ lancamentos: s.lancamentos.filter((l) => l.id !== id) })),

        fecharSemana: (contratoId, semana) =>
          set((s) => ({
            fechamentos: [...s.fechamentos, { id: uid(), contratoId, semana, fechadoEm: agoraISO(), fechadoPor: nome() }],
            lancamentos: s.lancamentos.map((l) =>
              l.contratoId === contratoId && l.semana === semana && l.status === 'rascunho'
                ? { ...l, status: 'enviado', historico: [...l.historico, evento('Enviou na semana fechada')] }
                : l,
            ),
          })),

        reenviar: (id) =>
          mudarLancamento(id, (l) => ({ ...l, status: 'enviado', motivo: undefined, historico: [...l.historico, evento('Corrigiu e reenviou')] })),

        decidir: (id, decisao, motivo) =>
          mudarLancamento(id, (l) => {
            const acao =
              decisao === 'aprovado' ? 'Aprovou' : decisao === 'ajuste' ? `Pediu ajuste: ${motivo ?? ''}` : `Recusou: ${motivo ?? ''}`
            return { ...l, status: decisao, motivo: decisao === 'aprovado' ? undefined : motivo, historico: [...l.historico, evento(acao)] }
          }),

        aprovarTodos: (contratoId) =>
          set((s) => ({
            // Quem não pode aprovar acima do limite deixa esses lançamentos para a diretoria.
            lancamentos: s.lancamentos.map((l) =>
              l.contratoId === contratoId && l.status === 'enviado' && (permissoesDe(quem(), s.permissoes).has('aprovar_alto') || l.valor <= s.config.limiteDiretoria)
                ? { ...l, status: 'aprovado', historico: [...l.historico, evento('Aprovou')] }
                : l,
            ),
          })),

        registrarPagamento: (contratoId, { data, comprovante, obs }) => {
          const s = get()
          const contrato = s.contratos.find((c) => c.id === contratoId)!
          const aPagar = s.lancamentos.filter((l) => l.contratoId === contratoId && l.status === 'aprovado')
          if (!aPagar.length) return
          const bruto = aPagar.reduce((a, l) => a + l.valor, 0)
          const retido = Math.round(bruto * contrato.retencaoPct) / 100
          const id = uid()
          const ids = new Set(aPagar.map((l) => l.id))
          set({
            pagamentos: [
              ...s.pagamentos,
              { id, contratoId, data, bruto, retido, liquido: bruto - retido, lancamentoIds: [...ids], comprovante, obs, registradoPor: nome() },
            ],
            lancamentos: s.lancamentos.map((l) =>
              ids.has(l.id) ? { ...l, status: 'pago', pagamentoId: id, historico: [...l.historico, evento('Registrou o pagamento')] } : l,
            ),
          })
        },

        comentar: (lancamentoId, texto) =>
          mudarLancamento(lancamentoId, (l) => ({
            ...l,
            comentarios: [
              ...l.comentarios,
              { id: uid(), em: agoraISO(), por: nome(), lado: ehExterno(quem()?.perfil ?? 'admin') ? 'construtora' : 'al', texto },
            ],
          })),

        salvarFuncionario: (f) =>
          set((s) => ({
            funcionarios: s.funcionarios.some((x) => x.id === f.id) ? s.funcionarios.map((x) => (x.id === f.id ? f : x)) : [...s.funcionarios, f],
          })),

        marcarPresenca: (funcionarioId, obraId, data, presenca, horasExtras) =>
          set((s) => {
            const resto = s.apontamentos.filter((a) => !(a.funcionarioId === funcionarioId && a.data === data))
            if (!presenca) return { apontamentos: resto }
            const atual = s.apontamentos.find((a) => a.funcionarioId === funcionarioId && a.data === data)
            const he = presenca === 'falta' ? 0 : (horasExtras ?? atual?.horasExtras ?? 0)
            return { apontamentos: [...resto, { id: atual?.id ?? uid(), funcionarioId, obraId, data, presenca, horasExtras: he }] }
          }),

        copiarDiaAnterior: (obraId, data) => {
          const s = get()
          let anterior = somarDias(data, -1)
          for (let i = 0; i < 7 && !s.apontamentos.some((a) => a.obraId === obraId && a.data === anterior); i++) anterior = somarDias(anterior, -1)
          const base = s.apontamentos.filter((a) => a.obraId === obraId && a.data === anterior && a.presenca !== 'falta')
          const jaTem = new Set(s.apontamentos.filter((a) => a.data === data).map((a) => a.funcionarioId))
          const novos = base
            .filter((a) => !jaTem.has(a.funcionarioId))
            .map((a) => ({ ...a, id: uid(), data, presenca: 'presente' as const, horasExtras: 0 }))
          set({ apontamentos: [...s.apontamentos, ...novos] })
          return novos.length
        },

        adicionarVale: (v) => set((s) => ({ vales: [...s.vales, { ...v, id: uid() }] })),
        pagarEquipe: (funcionarioId, semana, valor) =>
          set((s) => ({ pagamentosEquipe: [...s.pagamentosEquipe, { id: uid(), funcionarioId, semana, valor, pagoEm: agoraISO() }] })),

        criarRdo: (obraId, data) => {
          const s = get()
          const existente = s.rdos.find((r) => r.obraId === obraId && r.data === data)
          if (existente) return existente.id
          const numero = Math.max(0, ...s.rdos.filter((r) => r.obraId === obraId).map((r) => r.numero)) + 1
          const rdo: Rdo = {
            id: uid(),
            numero,
            obraId,
            data,
            responsavel: nome(),
            clima: { manha: { tempo: 'sol', praticavel: true }, tarde: { tempo: 'sol', praticavel: true } },
            producao: {},
            frota: s.equipamentos
              .filter((e) => e.obraId === obraId && e.ativo)
              .map((e) => {
                const parada = estaParada(s, e.id)
                return { equipamentoId: e.id, status: parada ? 'manutencao' : 'operando', horas: parada ? 0 : 8, diesel: 0 }
              }),
            ocorrencias: '',
            observacoes: '',
            status: 'rascunho',
          }
          set({ rdos: [...s.rdos, rdo] })
          return rdo.id
        },
        salvarRdo: (rdo) =>
          set((s) => {
            // A leitura final de cada máquina no RDO vira a leitura do horímetro/odômetro daquele dia.
            const novas: Leitura[] = rdo.frota
              .filter((f) => (f.leituraFinal ?? 0) > 0)
              .map((f) => ({ id: uid(), equipamentoId: f.equipamentoId, data: rdo.data, valor: f.leituraFinal!, origem: 'rdo' }))
            const chaves = new Set(novas.map((l) => l.equipamentoId))
            return {
              rdos: s.rdos.map((r) => (r.id === rdo.id ? rdo : r)),
              leituras: [...s.leituras.filter((l) => !(l.origem === 'rdo' && l.data === rdo.data && chaves.has(l.equipamentoId))), ...novas],
            }
          }),

        salvarEquipamento: (e, leituraInicial) =>
          set((s) => {
            const existe = s.equipamentos.some((x) => x.id === e.id)
            if (existe) return { equipamentos: s.equipamentos.map((x) => (x.id === e.id ? e : x)) }
            const hj = hoje()
            const base = leituraInicial ?? 0
            return {
              equipamentos: [...s.equipamentos, e],
              leituras: [...s.leituras, { id: uid(), equipamentoId: e.id, data: hj, valor: base, origem: 'manual' }],
              planos: [
                ...s.planos,
                ...planosPadrao(e.tipo).map(([nome, intervalo, unidade]) => ({ id: uid(), equipamentoId: e.id, nome, intervalo, unidade, ultimaData: hj, ultimaLeitura: base })),
              ],
            }
          }),

        lancarLeitura: (equipamentoId, data, valor) =>
          set((s) => ({ leituras: [...s.leituras, { id: uid(), equipamentoId, data, valor, origem: 'manual' }] })),

        salvarPlano: (p) => set((s) => ({ planos: s.planos.some((x) => x.id === p.id) ? s.planos.map((x) => (x.id === p.id ? p : x)) : [...s.planos, p] })),
        excluirPlano: (id) => set((s) => ({ planos: s.planos.filter((p) => p.id !== id) })),

        registrarPreventiva: (m) =>
          set((s) => {
            const atual = leituraAtual(s, m.equipamentoId)?.valor ?? 0
            const ids = new Set(m.planoIds)
            return {
              manutencoes: [
                ...s.manutencoes,
                { id: uid(), equipamentoId: m.equipamentoId, tipo: 'preventiva', planoIds: m.planoIds, abertaEm: m.data, concluidaEm: m.data, leitura: m.leitura, descricao: m.descricao, responsavel: m.responsavel, custo: m.custo, parada: false, anexos: m.anexos },
              ],
              planos: s.planos.map((p) => (ids.has(p.id) ? { ...p, ultimaData: m.data, ultimaLeitura: m.leitura } : p)),
              leituras: m.leitura > atual ? [...s.leituras, { id: uid(), equipamentoId: m.equipamentoId, data: m.data, valor: m.leitura, origem: 'manutencao' as const }] : s.leituras,
            }
          }),

        abrirChamado: (m) =>
          set((s) => ({
            manutencoes: [
              ...s.manutencoes,
              { id: uid(), equipamentoId: m.equipamentoId, tipo: 'corretiva', planoIds: [], abertaEm: m.data, leitura: leituraAtual(s, m.equipamentoId)?.valor, descricao: m.descricao, responsavel: undefined, parada: m.parada, anexos: m.anexos },
            ],
          })),

        concluirChamado: (id, m) =>
          set((s) => ({
            manutencoes: s.manutencoes.map((x) =>
              x.id === id ? { ...x, concluidaEm: m.data, solucao: m.solucao, responsavel: m.responsavel, custo: m.custo, anexos: [...x.anexos, ...m.anexos] } : x,
            ),
          })),

        salvarDocumento: (doc) =>
          set((s) => ({ documentos: s.documentos.some((x) => x.id === doc.id) ? s.documentos.map((x) => (x.id === doc.id ? doc : x)) : [...s.documentos, doc] })),
        excluirDocumento: (id) => set((s) => ({ documentos: s.documentos.filter((d) => d.id !== id) })),
      }
    },
    {
      name: 'al-obras-mvp-v1',
      version: 5,
      storage: createJSONStorage(() => localStorage),
      migrate: (salvo, versao) => {
        // Versões 2 e 3 trouxeram máquinas e mais histórico: dados salvos antes disso são trocados pelo exemplo novo.
        if (versao < 3) return { ...criarDadosDemo(), usuarioId: (salvo as { usuarioId?: string | null })?.usuarioId ?? null } as Estado
        let s = salvo as Estado
        // Versão 4: cada usuário passa a ter e-mail de acesso.
        if (versao < 4) s = { ...s, usuarios: s.usuarios.map((u) => (u.email ? u : { ...u, email: EMAILS_DEMO[u.id] })) }
        // Versão 5: perfis novos, convites e encarregado da construtora com várias obras. O resto dos dados fica como está.
        if (versao < 5) {
          const demo = criarDadosDemo()
          type Antigo = Usuario & { contratoId?: string }
          const usuarios = (s.usuarios as Antigo[]).map(({ contratoId, ...u }) =>
            u.perfil === 'construtora' && !u.contratoIds
              ? { ...u, contratoIds: [contratoId ?? s.contratos.find((k) => k.construtoraId === u.construtoraId)?.id].filter((x): x is string => !!x) }
              : u,
          )
          const emails = new Set(usuarios.map((u) => u.email?.toLowerCase()))
          const novos = demo.usuarios.filter((u) => !usuarios.some((x) => x.id === u.id) && !emails.has(u.email))
          s = { ...s, usuarios: [...usuarios, ...novos], convites: s.convites ?? demo.convites, permissoes: s.permissoes ?? structuredClone(PERMISSOES_PADRAO) }
        }
        return s as Estado
      },
      partialize: (s) => {
        const { config, usuarios, convites, permissoes, obras, servicos, construtoras, contratos, lancamentos, fechamentos, pagamentos, funcionarios, apontamentos, vales, pagamentosEquipe, equipamentos, leituras, planos, manutencoes, documentos, rdos, usuarioId, contratoPortalId } = s
        return { config, usuarios, convites, permissoes, obras, servicos, construtoras, contratos, lancamentos, fechamentos, pagamentos, funcionarios, apontamentos, vales, pagamentosEquipe, equipamentos, leituras, planos, manutencoes, documentos, rdos, usuarioId, contratoPortalId }
      },
    },
  ),
)

/** Usuário logado. Um acesso desativado deixa de valer na hora, mesmo com a sessão aberta. */
export function useUsuario(): Usuario | undefined {
  const id = useStore((s) => s.usuarioId)
  const usuarios = useStore((s) => s.usuarios)
  const u = usuarios.find((x) => x.id === id)
  return u && ativo(u) ? u : undefined
}

/** O que o usuário logado pode abrir e fazer. */
export function usePermissoes(): Set<Permissao> {
  const u = useUsuario()
  const tabela = useStore((s) => s.permissoes)
  return permissoesDe(u, tabela)
}

/** Obras (contratos) que o usuário da construtora enxerga. */
export function useContratosDoUsuario() {
  const u = useUsuario()
  const contratos = useStore((s) => s.contratos)
  return contratosDoUsuario(contratos, u)
}

/** Contrato aberto no portal: o escolhido, ou o primeiro que o usuário enxerga. */
export function useContratoDoUsuario() {
  const lista = useContratosDoUsuario()
  const escolhido = useStore((s) => s.contratoPortalId)
  return lista.find((c) => c.id === escolhido) ?? lista[0]
}

export const hojeISO = hoje
