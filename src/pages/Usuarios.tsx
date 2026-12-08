import { useState, type ReactNode } from 'react'
import { Building2, ChevronRight, Hourglass, MailCheck, ShieldCheck, UserPlus, UsersRound } from 'lucide-react'
import type { Convite, Perfil, PerfilInterno, Permissao, Usuario } from '../types'
import { useStore, useUsuario } from '../store/store'
import {
  alcance,
  ativo,
  ehExterno,
  GRUPOS_PERMISSAO,
  ondeAtua,
  PERFIS,
  PERFIS_AJUSTAVEIS,
  PERFIS_EXTERNOS,
  PERFIS_INTERNOS,
  situacaoConvite,
  vale,
  type InfoPermissao,
  type SituacaoConvite,
} from '../lib/acesso'
import { deISO, fmtData, fmtMomento, hoje, toISO } from '../lib/datas'
import { iniciais } from '../lib/formato'
import { obrasPropriasAtivas } from '../lib/obras'
import { Abas, Aviso, Botao, CabecalhoPagina, Campo, Cartao, cx, Entrada, Modal, Selecao, TituloSecao, Vazio } from '../components/ui'
import { EnviarConvite, EscolhaObras, ModalConvite } from '../components/Convites'

type Aba = 'al' | 'construtoras' | 'convites' | 'perfis'

// ---------- Peças ----------

function Avatar({ nome, apagado, pontilhado }: { nome: string; apagado?: boolean; pontilhado?: boolean }) {
  return (
    <span
      className={cx(
        'grid place-items-center size-10 rounded-full text-[14px] font-semibold shrink-0',
        pontilhado ? 'border-[1.5px] border-dashed border-grafite-300 text-grafite-500' : 'bg-grafite-900 text-ouro-400',
        apagado && 'opacity-40',
      )}
    >
      {iniciais(nome)}
    </span>
  )
}

function Etiqueta({ children, tom = 'neutro' }: { children: ReactNode; tom?: 'neutro' | 'ouro' | 'vermelho' | 'escuro' }) {
  const c = { neutro: 'bg-preenchimento text-grafite-700', ouro: 'bg-ouro-100 text-ouro-700', vermelho: 'bg-red-50 text-red-700', escuro: 'bg-grafite-900 text-white' }[tom]
  return <span className={cx('inline-flex items-center h-[22px] px-2 rounded-full text-[12px] font-semibold whitespace-nowrap', c)}>{children}</span>
}

/** "hoje, 07:40", "ontem, 18:05", "há 4 dias" ou a data. */
function quandoFoi(iso: string): string {
  const dia = toISO(new Date(iso))
  const dias = Math.round((deISO(hoje()).getTime() - deISO(dia).getTime()) / 864e5)
  const hora = new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (dias <= 0) return `hoje, ${hora}`
  if (dias === 1) return `ontem, ${hora}`
  if (dias < 7) return `há ${dias} dias`
  return fmtData(dia)
}

/** "vence hoje", "vence em 5 dias", "venceu em 03/12"… */
function textoValidade(c: Convite): string {
  const s = situacaoConvite(c)
  if (s === 'aceito') return `Aceito ${quandoFoi(c.aceitoEm!)}`
  if (s === 'cancelado') return `Cancelado ${quandoFoi(c.canceladoEm!)}`
  if (s === 'vencido') return `Venceu em ${fmtData(toISO(new Date(c.expiraEm)))}`
  const dias = Math.round((deISO(toISO(new Date(c.expiraEm))).getTime() - deISO(hoje()).getTime()) / 864e5)
  return dias <= 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : `Vence em ${dias} dias`
}

const SELO: Record<SituacaoConvite, { rotulo: string; tom: 'neutro' | 'ouro' | 'vermelho' | 'escuro' }> = {
  pendente: { rotulo: 'Esperando', tom: 'ouro' },
  aceito: { rotulo: 'Aceito', tom: 'escuro' },
  vencido: { rotulo: 'Venceu', tom: 'neutro' },
  cancelado: { rotulo: 'Cancelado', tom: 'neutro' },
}

function LinhaPessoa({ u, eu, onAbrir }: { u: Usuario; eu: boolean; onAbrir: () => void }) {
  const dados = useStore()
  const desativado = !ativo(u)
  return (
    <button type="button" onClick={onAbrir} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-fundo/70 active:bg-fundo transition-colors">
      <Avatar nome={u.nome} apagado={desativado} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 min-w-0">
          <span className={cx('text-[15px] font-semibold truncate', desativado && 'text-grafite-500')}>{u.nome}</span>
          {eu && <span className="text-[12px] text-grafite-500 shrink-0">você</span>}
          {desativado && <Etiqueta>Desativado</Etiqueta>}
        </span>
        <span className="block text-[13px] text-grafite-500 truncate mt-0.5">
          {PERFIS[u.perfil].nome}
          {!desativado && ` · ${alcance(u, dados)}`}
        </span>
      </span>
      <span className="hidden sm:block text-right shrink-0">
        <span className="block text-[13px] text-grafite-700">{u.email}</span>
        <span className="block text-[12px] text-grafite-500 mt-0.5">{desativado ? `Desativado em ${fmtData(toISO(new Date(u.desativadoEm!)))}` : u.ultimoAcesso ? `Entrou ${quandoFoi(u.ultimoAcesso)}` : 'Ainda não entrou'}</span>
      </span>
      <ChevronRight className="size-4 text-grafite-300 shrink-0" />
    </button>
  )
}

function LinhaConvite({ c, onAbrir }: { c: Convite; onAbrir: () => void }) {
  const dados = useStore()
  const s = situacaoConvite(c)
  const onde = ondeAtua(c, dados)
  return (
    <button type="button" onClick={onAbrir} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-fundo/70 active:bg-fundo transition-colors">
      <Avatar nome={c.nome} pontilhado />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 min-w-0">
          <span className="text-[15px] font-semibold truncate">{c.nome}</span>
          <Etiqueta tom={SELO[s].tom}>{s === 'pendente' ? 'Convite enviado' : SELO[s].rotulo}</Etiqueta>
        </span>
        <span className="block text-[13px] text-grafite-500 truncate mt-0.5">
          {PERFIS[c.perfil].nome}
          {onde && ` · ${onde}`}
        </span>
      </span>
      <span className="hidden sm:block text-right shrink-0">
        <span className="block text-[13px] text-grafite-700">{c.email}</span>
        <span className={cx('block text-[12px] mt-0.5', s === 'pendente' ? 'text-ouro-700 font-medium' : 'text-grafite-500')}>{textoValidade(c)}</span>
      </span>
      <ChevronRight className="size-4 text-grafite-300 shrink-0" />
    </button>
  )
}

const Lista = ({ children }: { children: ReactNode }) => <Cartao className="overflow-hidden divide-y divide-separador">{children}</Cartao>

// ---------- Tela ----------

export default function Usuarios() {
  const dados = useStore()
  const eu = useUsuario()!
  const [aba, setAba] = useState<Aba>('al')
  const [convidar, setConvidar] = useState<null | { tipo: 'al' | 'construtora'; construtoraId?: string }>(null)
  const [usuarioAberto, setUsuarioAberto] = useState<string | null>(null)
  const [conviteAberto, setConviteAberto] = useState<string | null>(null)

  const ordem = (u: Usuario) => [...PERFIS_INTERNOS, ...PERFIS_EXTERNOS].indexOf(u.perfil)
  const ordenar = (a: Usuario, b: Usuario) => Number(!ativo(a)) - Number(!ativo(b)) || ordem(a) - ordem(b) || a.nome.localeCompare(b.nome)
  const internos = dados.usuarios.filter((u) => !ehExterno(u.perfil)).sort(ordenar)
  const externos = dados.usuarios.filter((u) => ehExterno(u.perfil)).sort(ordenar)
  const pendentes = dados.convites.filter((c) => situacaoConvite(c) === 'pendente')
  const encerrados = dados.convites.filter((c) => situacaoConvite(c) !== 'pendente').sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))

  return (
    <div className="max-w-4xl">
      <CabecalhoPagina
        titulo="Usuários"
        subtitulo="Quem entra no sistema e o que cada um vê. A equipe de campo (CLT e diaristas) fica em Equipe."
        acoes={
          <Botao variante="primario" icone={UserPlus} onClick={() => setConvidar({ tipo: aba === 'construtoras' ? 'construtora' : 'al' })}>
            Convidar
          </Botao>
        }
      />

      <Abas
        abas={[
          { id: 'al', rotulo: 'Equipe da AL' },
          { id: 'construtoras', rotulo: 'Construtoras' },
          { id: 'convites', rotulo: 'Convites', contador: pendentes.length },
          { id: 'perfis', rotulo: 'Perfis' },
        ]}
        ativa={aba}
        onMudar={setAba}
      />

      {aba === 'al' && (
        <div className="space-y-4">
          <Lista>
            {internos.map((u) => (
              <LinhaPessoa key={u.id} u={u} eu={u.id === eu.id} onAbrir={() => setUsuarioAberto(u.id)} />
            ))}
            {pendentes
              .filter((c) => !ehExterno(c.perfil))
              .map((c) => (
                <LinhaConvite key={c.id} c={c} onAbrir={() => setConviteAberto(c.id)} />
              ))}
          </Lista>
        </div>
      )}

      {aba === 'construtoras' && (
        <div className="space-y-7">
          <Aviso tom="azul" icone={ShieldCheck}>
            Quem é de fora da AL entra só por convite e vê apenas as obras da própria construtora com a AL: a semana, os lançamentos e os pagamentos. Nunca vê equipe, máquinas, outras obras ou outras construtoras.
          </Aviso>
          {dados.construtoras.map((k) => {
            const pessoas = externos.filter((u) => u.construtoraId === k.id)
            const convites = pendentes.filter((c) => c.construtoraId === k.id)
            return (
              <section key={k.id}>
                <TituloSecao
                  acao={
                    <Botao tamanho="sm" variante="fantasma" icone={UserPlus} onClick={() => setConvidar({ tipo: 'construtora', construtoraId: k.id })}>
                      Convidar
                    </Botao>
                  }
                >
                  {k.nome}
                </TituloSecao>
                {pessoas.length + convites.length ? (
                  <Lista>
                    {pessoas.map((u) => (
                      <LinhaPessoa key={u.id} u={u} eu={false} onAbrir={() => setUsuarioAberto(u.id)} />
                    ))}
                    {convites.map((c) => (
                      <LinhaConvite key={c.id} c={c} onAbrir={() => setConviteAberto(c.id)} />
                    ))}
                  </Lista>
                ) : (
                  <Cartao className="px-4 py-5 text-[14px] text-grafite-500">Ninguém desta construtora tem acesso ainda.</Cartao>
                )}
              </section>
            )
          })}
          {!dados.construtoras.length && <Vazio icone={Building2} titulo="Nenhuma construtora cadastrada" texto="A construtora entra junto com a obra contratada, em Obras → Nova obra." />}
        </div>
      )}

      {aba === 'convites' && (
        <div className="space-y-7">
          <section>
            <TituloSecao>Esperando resposta</TituloSecao>
            {pendentes.length ? (
              <Lista>
                {pendentes.map((c) => (
                  <LinhaConvite key={c.id} c={c} onAbrir={() => setConviteAberto(c.id)} />
                ))}
              </Lista>
            ) : (
              <Cartao>
                <Vazio icone={MailCheck} titulo="Nenhum convite esperando" texto="Os convites aceitos viram usuários e saem desta lista." />
              </Cartao>
            )}
          </section>
          {encerrados.length > 0 && (
            <section>
              <TituloSecao>Encerrados</TituloSecao>
              <Lista>
                {encerrados.map((c) => (
                  <LinhaConvite key={c.id} c={c} onAbrir={() => setConviteAberto(c.id)} />
                ))}
              </Lista>
            </section>
          )}
        </div>
      )}

      {aba === 'perfis' && <Perfis eu={eu} />}

      {convidar && <ModalConvite aberto onFechar={() => setConvidar(null)} tipoInicial={convidar.tipo} construtoraInicial={convidar.construtoraId} />}
      {usuarioAberto && <ModalUsuario key={usuarioAberto} id={usuarioAberto} eu={eu} onFechar={() => setUsuarioAberto(null)} />}
      {conviteAberto && <ModalDetalheConvite id={conviteAberto} onFechar={() => setConviteAberto(null)} />}
    </div>
  )
}

// ---------- Editar um usuário ----------

function ModalUsuario({ id, eu, onFechar }: { id: string; eu: Usuario; onFechar: () => void }) {
  const dados = useStore()
  const original = dados.usuarios.find((u) => u.id === id)!
  const [u, setU] = useState<Usuario>(original)
  const [confirmar, setConfirmar] = useState(false)
  const externo = ehExterno(u.perfil)
  const ehEu = u.id === eu.id
  const adminsAtivos = dados.usuarios.filter((x) => x.perfil === 'admin' && ativo(x)).length
  const ultimoAdmin = original.perfil === 'admin' && ativo(original) && adminsAtivos <= 1
  const travaPerfil = ehEu || ultimoAdmin
  const desativado = !ativo(original)
  const convite = dados.convites.find((c) => c.id === u.conviteId)
  const construtora = dados.construtoras.find((c) => c.id === u.construtoraId)
  const obrasAL = obrasPropriasAtivas(dados)
  const contratos = dados.contratos.filter((k) => k.construtoraId === u.construtoraId && !dados.obras.find((o) => o.id === k.obraId)?.encerrada)
  const nomeObra = (obraId: string) => dados.obras.find((o) => o.id === obraId)?.nome ?? 'Obra'

  const mudaPerfil = (perfil: Perfil) => setU((x) => ({ ...x, perfil }))
  const salvar = () => {
    if (u.nome.trim().length < 3) return
    dados.salvarUsuario({
      ...u,
      nome: u.nome.trim(),
      cargo: u.cargo.trim(),
      obraIds: u.perfil === 'encarregado_al' ? (u.obraIds ?? []) : undefined,
      contratoIds: u.perfil === 'construtora' ? (u.contratoIds ?? []) : undefined,
    })
    onFechar()
  }

  let rodape: ReactNode
  if (confirmar)
    rodape = (
      <>
        <Botao variante="fantasma" onClick={() => setConfirmar(false)}>
          Voltar
        </Botao>
        <Botao
          variante="perigo"
          onClick={() => {
            dados.desativarUsuario(u.id)
            onFechar()
          }}
        >
          Desativar agora
        </Botao>
      </>
    )
  else
    rodape = (
      <>
        {desativado ? (
          <Botao
            variante="fantasma"
            className="mr-auto"
            onClick={() => {
              dados.reativarUsuario(u.id)
              onFechar()
            }}
          >
            Reativar acesso
          </Botao>
        ) : (
          !ehEu &&
          !ultimoAdmin && (
            <Botao variante="fantasma" className="mr-auto text-red-700" onClick={() => setConfirmar(true)}>
              Desativar acesso
            </Botao>
          )
        )}
        <Botao variante="fantasma" onClick={onFechar}>
          Cancelar
        </Botao>
        <Botao variante="escuro" onClick={salvar} disabled={u.nome.trim().length < 3}>
          Salvar
        </Botao>
      </>
    )

  return (
    <Modal aberto onFechar={onFechar} titulo={confirmar ? 'Desativar acesso?' : 'Usuário'} rodape={rodape}>
      {confirmar ? (
        <p className="text-[15px] leading-snug">
          {u.nome} sai do sistema na hora e não consegue mais entrar. O nome continua no histórico de tudo o que já fez. Dá para reativar depois.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <Avatar nome={original.nome} apagado={desativado} />
            <div className="min-w-0">
              <div className="text-[17px] font-semibold leading-tight truncate">{original.nome}</div>
              <div className="text-[13px] text-grafite-500 truncate">{[original.email, original.telefone].filter(Boolean).join(' · ')}</div>
            </div>
            {desativado && (
              <span className="ml-auto">
                <Etiqueta>Desativado</Etiqueta>
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Campo rotulo="Nome">
              <Entrada value={u.nome} onChange={(e) => setU({ ...u, nome: e.target.value })} />
            </Campo>
            <Campo rotulo="Cargo">
              <Entrada value={u.cargo} onChange={(e) => setU({ ...u, cargo: e.target.value })} />
            </Campo>
          </div>

          <Campo
            rotulo="Perfil"
            dica={ehEu ? 'Ninguém muda o próprio perfil: peça a outro administrador.' : ultimoAdmin ? 'É o único administrador ativo: o sistema precisa de pelo menos um.' : PERFIS[u.perfil].resumo}
          >
            <Selecao value={u.perfil} disabled={travaPerfil} onChange={(e) => mudaPerfil(e.target.value as Perfil)}>
              {(externo ? PERFIS_EXTERNOS : PERFIS_INTERNOS).map((p) => (
                <option key={p} value={p}>
                  {PERFIS[p].nome}
                </option>
              ))}
            </Selecao>
          </Campo>

          {u.perfil === 'encarregado_al' && (
            <div>
              <div className="text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">Obras em que faz a chamada e o RDO</div>
              {obrasAL.length ? (
                <EscolhaObras opcoes={obrasAL.map((o) => ({ id: o.id, nome: o.nome, detalhe: o.local }))} marcadas={u.obraIds ?? []} onMudar={(obraIds) => setU({ ...u, obraIds })} />
              ) : (
                <p className="text-[14px] text-grafite-500">Nenhuma obra da AL em andamento.</p>
              )}
            </div>
          )}
          {u.perfil === 'construtora' && (
            <div>
              <div className="text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">Obras da {construtora?.nome ?? 'construtora'} liberadas</div>
              {contratos.length ? (
                <EscolhaObras opcoes={contratos.map((k) => ({ id: k.id, nome: nomeObra(k.obraId) }))} marcadas={u.contratoIds ?? []} onMudar={(contratoIds) => setU({ ...u, contratoIds })} />
              ) : (
                <p className="text-[14px] text-grafite-500">Essa construtora não tem obra em andamento com a AL.</p>
              )}
            </div>
          )}
          {u.perfil === 'construtora_resp' && (
            <p className="rounded-[12px] bg-fundo px-3.5 py-3 text-[14px] text-grafite-700 leading-snug">Vê todas as obras da {construtora?.nome ?? 'construtora'} com a AL, inclusive as que forem cadastradas depois.</p>
          )}

          <dl className="grid grid-cols-2 gap-3 text-[13px] rounded-[14px] bg-fundo p-3.5">
            <div>
              <dt className="text-grafite-500">Último acesso</dt>
              <dd className="font-medium mt-0.5">{original.ultimoAcesso ? fmtMomento(original.ultimoAcesso) : 'Ainda não entrou'}</dd>
            </div>
            <div>
              <dt className="text-grafite-500">Acesso criado</dt>
              <dd className="font-medium mt-0.5">
                {original.criadoEm ? fmtData(toISO(new Date(original.criadoEm))) : 'Antes do sistema de convites'}
                {convite && <span className="block font-normal text-grafite-500">por convite de {convite.criadoPor}</span>}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Modal>
  )
}

// ---------- Detalhe de um convite ----------

function ModalDetalheConvite({ id, onFechar }: { id: string; onFechar: () => void }) {
  const dados = useStore()
  const c = dados.convites.find((x) => x.id === id)
  if (!c) return null
  const s = situacaoConvite(c)
  const onde = ondeAtua(c, dados)
  const usuario = dados.usuarios.find((u) => u.id === c.usuarioId)
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo="Convite"
      rodape={
        s === 'aceito' ? (
          <Botao variante="escuro" onClick={onFechar}>
            Fechar
          </Botao>
        ) : (
          <>
            {s === 'pendente' && (
              <Botao variante="fantasma" className="mr-auto text-red-700" onClick={() => dados.cancelarConvite(c.id)}>
                Cancelar convite
              </Botao>
            )}
            <Botao onClick={() => dados.novoLinkConvite(c.id, 7)} title="O link antigo deixa de valer">
              {s === 'pendente' ? 'Gerar link novo' : 'Enviar de novo'}
            </Botao>
            <Botao variante="escuro" onClick={onFechar}>
              Fechar
            </Botao>
          </>
        )
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar nome={c.nome} pontilhado />
          <div className="min-w-0 flex-1">
            <div className="text-[17px] font-semibold leading-tight truncate">{c.nome}</div>
            <div className="text-[13px] text-grafite-500 truncate">{[c.email, c.telefone].filter(Boolean).join(' · ')}</div>
          </div>
          <Etiqueta tom={SELO[s].tom}>{SELO[s].rotulo}</Etiqueta>
        </div>

        <div className="rounded-[14px] bg-fundo p-3.5">
          <div className="text-[15px] font-semibold">{PERFIS[c.perfil].nome}</div>
          {onde && <div className="text-[13px] text-grafite-700 mt-0.5">{onde}</div>}
          <div className="text-[13px] text-grafite-500 mt-1 leading-snug">{PERFIS[c.perfil].resumo}</div>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-[13px] px-1">
          <div>
            <dt className="text-grafite-500">Criado</dt>
            <dd className="font-medium mt-0.5">
              {fmtMomento(c.criadoEm)}
              <span className="block font-normal text-grafite-500">por {c.criadoPor}</span>
            </dd>
          </div>
          <div>
            <dt className="text-grafite-500">{s === 'aceito' ? 'Aceito' : s === 'cancelado' ? 'Cancelado' : 'Validade'}</dt>
            <dd className="font-medium mt-0.5">
              {s === 'aceito' ? fmtMomento(c.aceitoEm!) : s === 'cancelado' ? fmtMomento(c.canceladoEm!) : fmtMomento(c.expiraEm)}
              {s === 'aceito' && usuario && <span className="block font-normal text-grafite-500">virou o acesso de {usuario.nome}</span>}
              {s === 'vencido' && <span className="block font-normal text-grafite-500">não foi aberto a tempo</span>}
            </dd>
          </div>
        </dl>

        {s === 'pendente' && <EnviarConvite convite={c} />}
        {(s === 'vencido' || s === 'cancelado') && (
          <Aviso tom="azul" icone={Hourglass}>
            Este link não vale mais. “Enviar de novo” gera um link novo, válido por 7 dias, para a mesma pessoa e com o mesmo acesso.
          </Aviso>
        )}
      </div>
    </Modal>
  )
}

// ---------- Perfis ----------

/** Permissões que deixam de valer quando esta é desmarcada (as que dependem dela). */
function dependentes(p: Permissao): Permissao[] {
  const todas = GRUPOS_PERMISSAO.flatMap((g) => g.itens)
  const diretas = todas.filter((i) => i.requer === p).map((i) => i.id)
  return [...diretas, ...diretas.flatMap(dependentes)]
}

function Perfis({ eu }: { eu: Usuario }) {
  const dados = useStore()
  const pessoas = (p: Perfil) => dados.usuarios.filter((u) => u.perfil === p && ativo(u)).length
  const lista = (p: PerfilInterno) => (p === 'admin' ? GRUPOS_PERMISSAO.flatMap((g) => g.itens.map((i) => i.id)) : dados.permissoes[p])
  const alternar = (p: Exclude<PerfilInterno, 'admin'>, perm: Permissao, marcar: boolean) => {
    const atual = dados.permissoes[p]
    const fora = new Set([perm, ...dependentes(perm)])
    dados.salvarPermissoes(p, marcar ? [...atual, perm] : atual.filter((x) => !fora.has(x)))
  }
  const [perfilMovel, setPerfilMovel] = useState<PerfilInterno>('financeiro')

  /** Caixa de marcar de uma permissão num perfil (a mesma na tabela e na lista do celular). */
  const caixa = (p: PerfilInterno, i: InfoPermissao) => {
    const l = lista(p)
    const marcado = l.includes(i.id)
    const semBase = !!i.requer && !vale(l, i.requer)
    // Quem está mexendo não tira de si mesmo o acesso a esta tela.
    const propria = p === eu.perfil && i.id === 'usuarios'
    const travado = p === 'admin' || semBase || propria
    return (
      <input
        type="checkbox"
        aria-label={`${PERFIS[p].nome}: ${i.nome}`}
        title={p === 'admin' ? 'O administrador sempre pode tudo' : propria ? 'Você perderia o acesso a esta tela' : semBase ? 'Marque antes o item de cima' : undefined}
        checked={marcado && !semBase}
        disabled={travado}
        onChange={(e) => p !== 'admin' && alternar(p, i.id, e.target.checked)}
        className={cx('size-[18px] accent-grafite-900 align-middle', travado ? 'cursor-not-allowed' : 'cursor-pointer', semBase && 'opacity-30')}
      />
    )
  }

  return (
    <div className="space-y-8">
      <Aviso>Quem aprova e quem paga ainda depende de uma resposta da AL. Ajuste a tabela quando ela responder: a mudança vale na hora para todos do perfil.</Aviso>

      <section>
        <TituloSecao>Equipe da AL</TituloSecao>

        {/* Celular: um perfil por vez */}
        <div className="sm:hidden">
          <Selecao value={perfilMovel} onChange={(e) => setPerfilMovel(e.target.value as PerfilInterno)} aria-label="Perfil">
            {PERFIS_INTERNOS.map((p) => (
              <option key={p} value={p}>
                {PERFIS[p].nome} ({pessoas(p) === 1 ? '1 pessoa' : `${pessoas(p)} pessoas`})
              </option>
            ))}
          </Selecao>
          <p className="mt-2 px-1 text-[13px] text-grafite-500 leading-snug">
            {perfilMovel === 'admin' ? 'O administrador sempre pode tudo.' : PERFIS[perfilMovel].resumo} Obras que enxerga: {perfilMovel === 'encarregado_al' ? 'só as dele' : 'todas'}.
          </p>
          <Cartao className="mt-3 overflow-hidden">
            {GRUPOS_PERMISSAO.map((g) => (
              <div key={g.grupo}>
                <div className="bg-fundo/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-grafite-500">{g.grupo}</div>
                {g.itens.map((i) => (
                  <label key={i.id} className="flex items-center gap-3 px-4 py-3 border-t border-separador first-of-type:border-t-0">
                    <span className={cx('min-w-0 flex-1', i.requer && 'pl-3')}>
                      <span className="block text-[15px] leading-snug">{i.nome}</span>
                      {i.dica && <span className="block text-[12px] text-grafite-500 leading-snug">{i.dica}</span>}
                    </span>
                    {caixa(perfilMovel, i)}
                  </label>
                ))}
              </div>
            ))}
          </Cartao>
        </div>

        <Cartao className="overflow-hidden hidden sm:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-[14px] border-collapse">
              <thead>
                <tr className="text-left align-bottom">
                  <th className="sticky left-0 z-10 bg-white px-4 pt-4 pb-3 font-semibold text-[13px] text-grafite-500 w-[38%]">O que pode fazer</th>
                  {PERFIS_INTERNOS.map((p) => (
                    <th key={p} className="px-2 pt-4 pb-3 text-center font-semibold leading-tight">
                      {PERFIS[p].curto}
                      <span className="block text-[12px] font-normal text-grafite-500 mt-0.5">{pessoas(p) === 1 ? '1 pessoa' : `${pessoas(p)} pessoas`}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GRUPOS_PERMISSAO.map((g) => [
                  <tr key={g.grupo}>
                    <td colSpan={PERFIS_INTERNOS.length + 1} className="sticky left-0 bg-fundo/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-grafite-500">
                      {g.grupo}
                    </td>
                  </tr>,
                  ...g.itens.map((i) => (
                    <tr key={i.id} className="border-t border-separador first:border-t-0">
                      <td className="sticky left-0 z-10 bg-white px-4 py-2.5">
                        <div className={cx('leading-snug', i.requer && 'pl-3')}>{i.nome}</div>
                        {i.dica && <div className={cx('text-[12px] text-grafite-500 leading-snug', i.requer && 'pl-3')}>{i.dica}</div>}
                      </td>
                      {PERFIS_INTERNOS.map((p) => (
                        <td key={p} className="px-2 py-2.5 text-center">
                          {caixa(p, i)}
                        </td>
                      ))}
                    </tr>
                  )),
                ])}
                <tr>
                  <td colSpan={PERFIS_INTERNOS.length + 1} className="sticky left-0 bg-fundo/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-grafite-500">
                    Alcance
                  </td>
                </tr>
                <tr>
                  <td className="sticky left-0 z-10 bg-white px-4 py-3">Obras que enxerga</td>
                  {PERFIS_INTERNOS.map((p) => (
                    <td key={p} className="px-2 py-3 text-center text-[13px] text-grafite-700">
                      {p === 'encarregado_al' ? 'Só as dele' : 'Todas'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Cartao>
        <p className="mt-2 px-1 text-[13px] text-grafite-500 hidden sm:block">
          O administrador sempre pode tudo. {PERFIS_AJUSTAVEIS.length} perfis podem ser ajustados; as obras de cada encarregado são escolhidas no convite ou no cadastro da obra.
        </p>
      </section>

      <section>
        <TituloSecao>Quem é de fora da AL</TituloSecao>
        <div className="grid sm:grid-cols-2 gap-3">
          {PERFIS_EXTERNOS.map((p) => (
            <Cartao key={p} className="p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid place-items-center size-9 rounded-[10px] bg-grafite-900 text-ouro-400">
                  {p === 'construtora' ? <UsersRound className="size-[18px]" /> : <Building2 className="size-[18px]" />}
                </span>
                <div>
                  <div className="font-semibold leading-tight">{PERFIS[p].nome}</div>
                  <div className="text-[12px] text-grafite-500">{pessoas(p) === 1 ? '1 pessoa' : `${pessoas(p)} pessoas`}</div>
                </div>
              </div>
              <p className="mt-3 text-[14px] text-grafite-700 leading-snug">{PERFIS[p].resumo}</p>
            </Cartao>
          ))}
        </div>
        <Cartao className="mt-3 p-4">
          <ul className="space-y-2 text-[14px] text-grafite-700 leading-snug">
            {[
              'Só entra por convite da AL. Ninguém se cadastra sozinho.',
              'O convite é pessoal, vale por poucos dias e só pode ser usado uma vez. Perfil e obras já vêm definidos: a pessoa só escolhe a senha.',
              'Vê apenas as obras da própria construtora com a AL. Equipe, máquinas, RDO, outras obras e outras construtoras ficam fechados.',
              'Quando a obra é encerrada, não entram lançamentos novos nela; o histórico e os pagamentos continuam à vista.',
              'Se a pessoa sair da construtora, a AL desativa o acesso na hora. O histórico continua com o nome dela.',
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <ShieldCheck className="size-4 shrink-0 mt-0.5 text-ouro-600" />
                {t}
              </li>
            ))}
          </ul>
        </Cartao>
      </section>
    </div>
  )
}
