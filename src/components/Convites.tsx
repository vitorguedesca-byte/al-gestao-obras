import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { AlertCircle, Check, Copy, ExternalLink, Mail, MessageCircle } from 'lucide-react'
import type { Convite, Perfil, PerfilExterno, PerfilInterno } from '../types'
import { useStore, type NovoConvite } from '../store/store'
import { ativo, contratosDoUsuario, ehExterno, linkConvite, mensagemConvite, PERFIS, PERFIS_EXTERNOS, PERFIS_INTERNOS, situacaoConvite, VALIDADES, whatsapp } from '../lib/acesso'
import { emailValido, obrasPropriasAtivas } from '../lib/obras'
import { fmtMomento } from '../lib/datas'
import { Botao, Campo, cx, Entrada, Modal, Segmentado, Selecao } from './ui'

const linkBotao =
  'inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full text-[14px] font-medium whitespace-nowrap bg-preenchimento text-grafite-900 hover:bg-[rgba(118,118,128,0.18)] transition-[transform,background-color] duration-100 active:scale-[0.97]'

/** Link do convite com as formas de enviar: copiar, WhatsApp, e-mail e (na demonstração) abrir aqui mesmo. */
export function EnviarConvite({ convite }: { convite: Convite }) {
  const dados = useStore()
  const navigate = useNavigate()
  const [copiado, setCopiado] = useState(false)
  const link = linkConvite(convite.token)
  const texto = mensagemConvite(convite, dados)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      /* sem permissão para a área de transferência: o campo continua selecionável */
    }
    setCopiado(true)
    setTimeout(() => setCopiado(false), 1800)
  }
  return (
    <div>
      <div className="rounded-[14px] bg-fundo p-2 pl-3.5 flex items-center gap-2">
        <input
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          aria-label="Link do convite"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-grafite-700 outline-none truncate"
        />
        <Botao tamanho="sm" variante={copiado ? 'escuro' : 'secundario'} icone={copiado ? Check : Copy} onClick={copiar} className="bg-white">
          {copiado ? 'Copiado' : 'Copiar'}
        </Botao>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-2">
        <a className={linkBotao} href={whatsapp(convite.telefone, texto)} target="_blank" rel="noreferrer">
          <MessageCircle className="size-[17px]" strokeWidth={2.2} /> WhatsApp
        </a>
        <a className={linkBotao} href={`mailto:${convite.email}?subject=${encodeURIComponent('Seu acesso ao sistema de obras da AL')}&body=${encodeURIComponent(texto)}`}>
          <Mail className="size-[17px]" strokeWidth={2.2} /> E-mail
        </a>
      </div>
      <button type="button" onClick={() => navigate(`/convite/${convite.token}`)} className="mt-3 w-full inline-flex items-center justify-center gap-1.5 text-[13px] font-medium text-ouro-700 hover:underline underline-offset-2">
        <ExternalLink className="size-3.5" /> Abrir o convite neste navegador, para testar
      </button>
    </div>
  )
}

/** Cargo que aparece ao lado do nome, quando quem convida não escreve outro. */
export function cargoPadrao(perfil: Perfil, nomeConstrutora?: string): string {
  if (perfil === 'construtora') return `Encarregado · ${nomeConstrutora ?? 'Construtora'}`
  if (perfil === 'construtora_resp') return `Responsável · ${nomeConstrutora ?? 'Construtora'}`
  if (perfil === 'encarregado_al') return 'Encarregado de obra · AL'
  if (perfil === 'engenheiro') return 'Engenheiro de obra · AL'
  return PERFIS[perfil].nome
}

function OpcaoPerfil({ perfil, ativa, onClick }: { perfil: Perfil; ativa: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativa}
      className={cx(
        'w-full rounded-[14px] border px-3.5 py-2.5 text-left transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.99]',
        ativa ? 'border-grafite-900 ring-1 ring-grafite-900' : 'border-grafite-300 hover:border-grafite-500',
      )}
    >
      <div className="font-semibold text-[15px]">{PERFIS[perfil].nome}</div>
      <div className="text-[13px] text-grafite-500 leading-snug mt-0.5">{PERFIS[perfil].resumo}</div>
    </button>
  )
}

/** Lista de obras com caixa de marcar. */
export function EscolhaObras({ opcoes, marcadas, onMudar }: { opcoes: { id: string; nome: string; detalhe?: string }[]; marcadas: string[]; onMudar: (ids: string[]) => void }) {
  return (
    <div className="rounded-[14px] border border-grafite-300 divide-y divide-separador">
      {opcoes.map((o) => (
        <label key={o.id} className="flex items-center gap-3 px-3.5 py-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={marcadas.includes(o.id)}
            onChange={(e) => onMudar(e.target.checked ? [...marcadas, o.id] : marcadas.filter((x) => x !== o.id))}
            className="size-[18px] accent-grafite-900 shrink-0"
          />
          <span className="min-w-0">
            <span className="block text-[15px] leading-tight">{o.nome}</span>
            {o.detalhe && <span className="block text-[12px] text-grafite-500 mt-0.5">{o.detalhe}</span>}
          </span>
        </label>
      ))}
    </div>
  )
}

/** E-mails que já não podem receber convite: de quem tem acesso ativo ou de convite ainda pendente. */
export function useEmailsEmUso() {
  const usuarios = useStore((s) => s.usuarios)
  const convites = useStore((s) => s.convites)
  return new Set([
    ...usuarios.filter(ativo).map((u) => u.email?.toLowerCase()),
    ...convites.filter((c) => situacaoConvite(c) === 'pendente').map((c) => c.email),
  ].filter((e): e is string => !!e))
}

type Tipo = 'al' | 'construtora'

/** Folha para convidar alguém: quem é, o que pode fazer e onde. Depois de criado, mostra o link para enviar. */
export function ModalConvite({ aberto, onFechar, tipoInicial = 'al', construtoraInicial }: { aberto: boolean; onFechar: () => void; tipoInicial?: Tipo; construtoraInicial?: string }) {
  const dados = useStore()
  const emUso = useEmailsEmUso()
  const [tipo, setTipo] = useState<Tipo>(tipoInicial)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [cargo, setCargo] = useState('')
  const [perfilAL, setPerfilAL] = useState<PerfilInterno>('encarregado_al')
  const [perfilExt, setPerfilExt] = useState<PerfilExterno>('construtora')
  const [obraIds, setObraIds] = useState<string[]>([])
  const [construtoraId, setConstrutoraId] = useState(construtoraInicial ?? dados.construtoras[0]?.id ?? '')
  const [contratoIds, setContratoIds] = useState<string[]>([])
  const [dias, setDias] = useState(7)
  const [erro, setErro] = useState('')
  const [criado, setCriado] = useState<Convite | null>(null)

  const perfil: Perfil = tipo === 'al' ? perfilAL : perfilExt
  const construtora = dados.construtoras.find((c) => c.id === construtoraId)
  const obrasAL = obrasPropriasAtivas(dados)
  const nomeObra = (id: string) => dados.obras.find((o) => o.id === id)
  const contratosDaConstrutora = contratosDoUsuario(dados.contratos, { perfil: 'construtora_resp', construtoraId }).filter((k) => !nomeObra(k.obraId)?.encerrada)

  const limpar = () => {
    setNome('')
    setEmail('')
    setTelefone('')
    setCargo('')
    setObraIds([])
    setContratoIds([])
    setErro('')
    setCriado(null)
  }
  const fechar = () => {
    limpar()
    onFechar()
  }

  const criar = (e: FormEvent) => {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    if (nome.trim().length < 3) return setErro('Digite o nome completo.')
    if (!emailValido(em)) return setErro('Esse e-mail não parece certo.')
    if (emUso.has(em)) return setErro('Esse e-mail já tem acesso ou um convite esperando resposta.')
    if (tipo === 'construtora' && !construtora) return setErro('Escolha a construtora.')
    if (perfil === 'encarregado_al' && obrasAL.length && !obraIds.length) return setErro('Marque pelo menos uma obra para o encarregado.')
    if (perfil === 'construtora' && !contratoIds.length)
      return setErro(contratosDaConstrutora.length ? 'Marque pelo menos uma obra para o encarregado.' : 'Essa construtora ainda não tem obra em andamento com a AL.')
    const novo: NovoConvite = {
      nome: nome.trim(),
      email: em,
      telefone: telefone.trim() || undefined,
      perfil,
      cargo: cargo.trim() || cargoPadrao(perfil, construtora?.nome),
      construtoraId: ehExterno(perfil) ? construtoraId : undefined,
      contratoIds: perfil === 'construtora' ? contratoIds : undefined,
      obraIds: perfil === 'encarregado_al' ? obraIds : undefined,
      dias,
    }
    setCriado(dados.criarConvite(novo))
  }

  if (criado)
    return (
      <Modal
        aberto={aberto}
        onFechar={fechar}
        titulo="Convite pronto"
        rodape={
          <>
            <Botao variante="fantasma" onClick={limpar}>
              Convidar outra pessoa
            </Botao>
            <Botao variante="escuro" onClick={fechar}>
              Concluir
            </Botao>
          </>
        }
      >
        <p className="text-[15px] text-grafite-700 leading-snug mb-4">
          Envie o link para <strong className="font-semibold text-grafite-900">{criado.nome}</strong>. Ele vale até {fmtMomento(criado.expiraEm)} e só pode ser usado uma vez. A pessoa
          escolhe a senha e já entra como {PERFIS[criado.perfil].nome.toLowerCase()}.
        </p>
        <EnviarConvite convite={criado} />
      </Modal>
    )

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      titulo="Convidar"
      rodape={
        <>
          <Botao variante="fantasma" onClick={fechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form="form-convite" variante="primario">
            Criar convite
          </Botao>
        </>
      }
    >
      <form id="form-convite" onSubmit={criar} className="space-y-5" noValidate>
        <Segmentado
          className="mb-0"
          abas={[
            { id: 'al', rotulo: 'Equipe da AL' },
            { id: 'construtora', rotulo: 'Construtora' },
          ]}
          ativa={tipo}
          onMudar={(t) => (setTipo(t), setErro(''))}
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <Campo rotulo="Nome" className="sm:col-span-2">
            <Entrada value={nome} onChange={(e) => (setNome(e.target.value), setErro(''))} autoComplete="off" />
          </Campo>
          <Campo rotulo="E-mail">
            <Entrada type="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="nome@empresa.com.br" value={email} onChange={(e) => (setEmail(e.target.value), setErro(''))} />
          </Campo>
          <Campo rotulo="WhatsApp (opcional)">
            <Entrada type="tel" inputMode="tel" placeholder="(11) 90000-0000" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          </Campo>
        </div>

        {tipo === 'construtora' && (
          <Campo rotulo="Construtora">
            {dados.construtoras.length ? (
              <Selecao value={construtoraId} onChange={(e) => (setConstrutoraId(e.target.value), setContratoIds([]), setErro(''))}>
                {dados.construtoras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </Selecao>
            ) : (
              <p className="text-[14px] text-grafite-500">Nenhuma construtora cadastrada. Ela entra junto com a obra, em Obras → Nova obra.</p>
            )}
          </Campo>
        )}

        <div>
          <div className="text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">Perfil</div>
          <div className="space-y-2">
            {tipo === 'al'
              ? PERFIS_INTERNOS.map((p) => <OpcaoPerfil key={p} perfil={p} ativa={perfilAL === p} onClick={() => (setPerfilAL(p), setErro(''))} />)
              : PERFIS_EXTERNOS.map((p) => <OpcaoPerfil key={p} perfil={p} ativa={perfilExt === p} onClick={() => (setPerfilExt(p), setErro(''))} />)}
          </div>
        </div>

        {perfil === 'encarregado_al' && (
          <div>
            <div className="text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">Obras em que faz a chamada e o RDO</div>
            {obrasAL.length ? (
              <EscolhaObras opcoes={obrasAL.map((o) => ({ id: o.id, nome: o.nome, detalhe: o.local }))} marcadas={obraIds} onMudar={(ids) => (setObraIds(ids), setErro(''))} />
            ) : (
              <p className="text-[14px] text-grafite-500">Nenhuma obra da AL em andamento. Dá para liberar depois, no cadastro da obra.</p>
            )}
          </div>
        )}
        {perfil === 'construtora' && construtora && (
          <div>
            <div className="text-[13px] font-medium text-grafite-700 mb-1.5 px-0.5">Obras em que lança os gastos</div>
            {contratosDaConstrutora.length ? (
              <EscolhaObras
                opcoes={contratosDaConstrutora.map((k) => ({ id: k.id, nome: nomeObra(k.obraId)?.nome ?? 'Obra', detalhe: k.modalidade === 'empreitada' ? 'Empreitada' : 'Administração' }))}
                marcadas={contratoIds}
                onMudar={(ids) => (setContratoIds(ids), setErro(''))}
              />
            ) : (
              <p className="text-[14px] text-grafite-500">Essa construtora ainda não tem obra em andamento com a AL.</p>
            )}
          </div>
        )}
        {perfil === 'construtora_resp' && construtora && (
          <p className="rounded-[12px] bg-fundo px-3.5 py-3 text-[14px] text-grafite-700 leading-snug">
            Vê todas as obras da {construtora.nome} com a AL, inclusive as que forem cadastradas depois. Nunca vê equipe, máquinas nem outras construtoras.
          </p>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <Campo rotulo="Cargo (opcional)" dica="Aparece ao lado do nome.">
            <Entrada value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder={cargoPadrao(perfil, construtora?.nome)} />
          </Campo>
          <Campo rotulo="O link vale por">
            <Selecao value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              {VALIDADES.map((v) => (
                <option key={v.dias} value={v.dias}>
                  {v.rotulo}
                </option>
              ))}
            </Selecao>
          </Campo>
        </div>

        {erro && (
          <p role="alert" className="flex items-start gap-1.5 text-[13px] text-red-700">
            <AlertCircle className="size-4 shrink-0 mt-px" /> {erro}
          </p>
        )}
      </form>
    </Modal>
  )
}
