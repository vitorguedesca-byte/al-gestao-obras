import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Banknote, Check, CheckCheck, Inbox, Upload } from 'lucide-react'
import type { Anexo } from '../types'
import { usePermissoes, useStore } from '../store/store'
import { totaisContrato } from '../lib/calculos'
import { hoje } from '../lib/datas'
import { dinheiro } from '../lib/formato'
import { lerAnexo } from '../lib/anexos'
import { Abas, Aviso, Botao, CabecalhoPagina, Campo, Cartao, Entrada, Modal, Vazio } from '../components/ui'
import { ListaPagamentos, ListaSemanas, ResumoContrato } from '../components/Contrato'
import { DetalheLancamento, LinhaLancamento, MiniaturaAnexo } from '../components/Lancamentos'

export default function ContratoDetalhe() {
  const { id } = useParams()
  const dados = useStore()
  const pode = usePermissoes()
  const [aba, setAba] = useState<'analise' | 'semanas' | 'pagamentos'>('analise')
  const [aberto, setAberto] = useState<string | null>(null)
  const [pagando, setPagando] = useState(false)
  const contrato = dados.contratos.find((c) => c.id === id)
  if (!contrato) return <Vazio icone={Inbox} titulo="Contrato não encontrado" />
  const construtora = dados.construtoras.find((c) => c.id === contrato.construtoraId)!
  const obra = dados.obras.find((o) => o.id === contrato.obraId)!
  const t = totaisContrato(dados, contrato.id)
  const pendentes = dados.lancamentos.filter((l) => l.contratoId === contrato.id && (l.status === 'enviado' || l.status === 'ajuste' || l.status === 'aprovado'))
  // Sem a permissão de aprovar acima do limite, esses lançamentos ficam para a diretoria.
  const podeAprovar = (valor: number) => pode.has('aprovar') && (pode.has('aprovar_alto') || valor <= dados.config.limiteDiretoria)
  const qtdEnviados = pendentes.filter((l) => l.status === 'enviado' && podeAprovar(l.valor)).length

  return (
    <div>
      <Link to="/construtoras" className="inline-flex items-center gap-1 text-sm text-grafite-500 hover:text-grafite-900 mb-3">
        <ArrowLeft className="size-4" /> Construtoras
      </Link>
      <CabecalhoPagina
        titulo={construtora.nome}
        subtitulo={
          <>
            {obra.nome} · PIX {construtora.pix}
          </>
        }
        acoes={
          <>
            {qtdEnviados > 0 && (
              <Botao icone={CheckCheck} onClick={() => dados.aprovarTodos(contrato.id)}>
                Aprovar todos em análise ({qtdEnviados})
              </Botao>
            )}
            {pode.has('pagar') && (
              <Botao variante="primario" icone={Banknote} disabled={t.aprovado <= 0} onClick={() => setPagando(true)}>
                Registrar pagamento {t.aprovado > 0 && dinheiro(t.aPagarLiquido)}
              </Botao>
            )}
          </>
        }
      />
      <ResumoContrato contrato={contrato} />

      <div className="mt-6">
        <Abas
          abas={[
            { id: 'analise', rotulo: 'Para analisar e pagar', contador: pendentes.length },
            { id: 'semanas', rotulo: 'Todas as semanas' },
            { id: 'pagamentos', rotulo: 'Pagamentos' },
          ]}
          ativa={aba}
          onMudar={setAba}
        />
        {aba === 'analise' && (
          <Cartao>
            {pendentes.length ? (
              <div className="divide-y divide-black/5">
                {pendentes.map((l) => (
                  <LinhaLancamento
                    key={l.id}
                    l={l}
                    onAbrir={() => setAberto(l.id)}
                    acoes={
                      l.status === 'enviado' &&
                      podeAprovar(l.valor) && (
                        <Botao tamanho="sm" variante="sucesso" icone={Check} onClick={() => dados.decidir(l.id, 'aprovado')} aria-label="Aprovar">
                          <span className="hidden sm:inline">Aprovar</span>
                        </Botao>
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <Vazio icone={Inbox} titulo="Nada pendente" texto="Quando a construtora fechar a semana, os lançamentos aparecem aqui para você aprovar." />
            )}
          </Cartao>
        )}
        {aba === 'semanas' && <ListaSemanas contratoId={contrato.id} onAbrir={setAberto} />}
        {aba === 'pagamentos' && <ListaPagamentos contratoId={contrato.id} />}
      </div>

      <DetalheLancamento id={aberto} onFechar={() => setAberto(null)} />
      {pagando && <ModalPagamento contratoId={contrato.id} onFechar={() => setPagando(false)} />}
    </div>
  )
}

function ModalPagamento({ contratoId, onFechar }: { contratoId: string; onFechar: () => void }) {
  const dados = useStore()
  const contrato = dados.contratos.find((c) => c.id === contratoId)!
  const t = totaisContrato(dados, contratoId)
  const aprovados = dados.lancamentos.filter((l) => l.contratoId === contratoId && l.status === 'aprovado')
  const [data, setData] = useState(hoje())
  const [comprovante, setComprovante] = useState<Anexo | undefined>()
  const [obs, setObs] = useState('')
  const entrada = useRef<HTMLInputElement>(null)
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo="Registrar pagamento"
      rodape={
        <>
          <Botao variante="fantasma" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao
            variante="primario"
            icone={Banknote}
            onClick={() => {
              dados.registrarPagamento(contratoId, { data, comprovante, obs: obs.trim() || undefined })
              onFechar()
            }}
          >
            Confirmar {dinheiro(t.aPagarLiquido)}
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <Aviso tom="azul">O sistema registra o pagamento e avisa a construtora. A transferência continua sendo feita no banco.</Aviso>
        <div className="rounded-lg border border-black/10 divide-y divide-black/5">
          {aprovados.map((l) => (
            <div key={l.id} className="flex justify-between gap-3 px-3 py-2 text-sm">
              <span className="truncate">{l.descricao}</span>
              <span className="font-semibold shrink-0">{dinheiro(l.valor)}</span>
            </div>
          ))}
          <div className="px-3 py-2 text-sm space-y-1 bg-fundo/60">
            <div className="flex justify-between">
              <span>Aprovado (bruto)</span>
              <span>{dinheiro(t.aprovado)}</span>
            </div>
            {contrato.retencaoPct > 0 && (
              <div className="flex justify-between text-grafite-500">
                <span>Retenção técnica {contrato.retencaoPct}%</span>
                <span>− {dinheiro(t.retencaoAPagar)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base">
              <span>A transferir</span>
              <span>{dinheiro(t.aPagarLiquido)}</span>
            </div>
          </div>
        </div>
        <Campo rotulo="Data do pagamento">
          <Entrada type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </Campo>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1">Comprovante</span>
          <div className="flex items-center gap-2">
            {comprovante && <MiniaturaAnexo a={comprovante} />}
            <Botao icone={Upload} onClick={() => entrada.current?.click()}>
              {comprovante ? 'Trocar' : 'Anexar comprovante'}
            </Botao>
            <input
              ref={entrada}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (f) setComprovante(await lerAnexo(f))
              }}
            />
          </div>
        </div>
        <Campo rotulo="Observação (opcional)">
          <Entrada value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: PIX Banco do Brasil" />
        </Campo>
      </div>
    </Modal>
  )
}
