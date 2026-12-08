import { useState } from 'react'
import { AlarmClock, CalendarCheck, Lock, Plus, Undo2 } from 'lucide-react'
import type { Lancamento } from '../types'
import { useContratoDoUsuario, useStore } from '../store/store'
import { semanaAbertaContrato, statusSemana, totaisContrato, totaisLancamentos } from '../lib/calculos'
import { diaNaSemana, diaPagamento, fmt, fmtData, fmtSemana, NOMES_DIAS } from '../lib/datas'
import { dinheiro } from '../lib/formato'
import { Aviso, Botao, CabecalhoPagina, Cartao, Kpi, Modal, TituloSecao, Vazio } from '../components/ui'
import { DetalheLancamento, FormLancamento, LinhaLancamento } from '../components/Lancamentos'
import { SeloSemana } from '../components/status'
import { ObraDoPortal } from '../components/Contrato'

export default function PortalSemana() {
  const dados = useStore()
  const contrato = useContratoDoUsuario()
  const [aberto, setAberto] = useState<string | null>(null)
  const [form, setForm] = useState<{ aberto: boolean; editando: Lancamento | null }>({ aberto: false, editando: null })
  const [confirmar, setConfirmar] = useState(false)
  if (!contrato) return <Vazio icone={CalendarCheck} titulo="Nenhuma obra liberada" texto="Ainda não há obra da AL liberada para o seu acesso. Fale com o escritório da AL." />

  const construtora = dados.construtoras.find((c) => c.id === contrato.construtoraId)!
  // Obra encerrada: não entram lançamentos novos; o que já existe continua visível.
  const encerrada = dados.obras.find((o) => o.id === contrato.obraId)?.encerrada
  const semana = semanaAbertaContrato(dados, contrato.id)
  const status = statusSemana(dados, contrato.id, semana)
  const daSemana = dados.lancamentos.filter((l) => l.contratoId === contrato.id && l.semana === semana)
  const ajustes = dados.lancamentos.filter((l) => l.contratoId === contrato.id && l.status === 'ajuste')
  const t = totaisLancamentos(daSemana)
  const tc = totaisContrato(dados, contrato.id)

  const abrirEdicao = (l: Lancamento) => {
    setAberto(null)
    setForm({ aberto: true, editando: l })
  }

  return (
    <div>
      <CabecalhoPagina
        titulo="Minha semana"
        subtitulo={<ObraDoPortal prefixo={construtora.nome} />}
        acoes={
          !encerrada && (
            <Botao variante="primario" icone={Plus} onClick={() => setForm({ aberto: true, editando: null })}>
              Novo lançamento
            </Botao>
          )
        }
      />

      {encerrada && (
        <div className="mb-4">
          <Aviso icone={Lock}>Obra encerrada em {fmtData(encerrada)}. Não entram lançamentos novos; a semana, os lançamentos e os pagamentos continuam aqui para consulta.</Aviso>
        </div>
      )}

      <div className="rounded-[20px] p-5 mb-4 bg-grafite-900 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-white/55 font-semibold">Semana de lançamento</div>
            <div className="text-xl font-bold mt-0.5">{fmtSemana(semana)}</div>
            <div className="text-sm text-white/70 mt-1 flex items-center gap-1.5">
              <AlarmClock className="size-4 text-ouro-400" />
              Corte: {NOMES_DIAS[dados.config.diaCorte]} {fmt(diaNaSemana(semana, dados.config.diaCorte), 'dd/MM')} às {dados.config.horaCorte} · pagamento{' '}
              {NOMES_DIAS[dados.config.diaPagamento]} {fmt(diaPagamento(semana, dados.config), 'dd/MM')}
            </div>
          </div>
          <span className="rounded-full bg-white">
            <SeloSemana status={status} />
          </span>
        </div>
      </div>

      {status === 'atrasada' && (
        <div className="mb-4">
          <Aviso tom="vermelho" icone={AlarmClock}>
            O horário de corte desta semana já passou. Feche a semana agora para a AL analisar; o que não for aprovado a tempo vai para o pagamento seguinte.
          </Aviso>
        </div>
      )}

      {ajustes.length > 0 && (
        <Cartao className="mb-5 border-orange-200">
          <div className="px-4 pt-4 flex items-center gap-2 text-orange-800">
            <Undo2 className="size-5" />
            <h2 className="font-bold">A AL pediu ajuste em {ajustes.length === 1 ? '1 lançamento' : `${ajustes.length} lançamentos`}</h2>
          </div>
          <p className="px-4 text-sm text-grafite-500 mt-0.5">Corrija e reenvie para entrar no próximo pagamento.</p>
          <div className="divide-y divide-black/5 mt-2">
            {ajustes.map((l) => (
              <LinhaLancamento key={l.id} l={l} onAbrir={() => setAberto(l.id)} />
            ))}
          </div>
        </Cartao>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <Kpi valor={dinheiro(t.lancado)} rotulo="Lançado nesta semana" tom="ouro" />
        <Kpi valor={dinheiro(tc.emAnalise)} rotulo="Em análise na AL" tom="azul" />
        <Kpi valor={dinheiro(tc.aprovado)} rotulo="Aprovado, aguardando pagamento" tom="verde" />
        <Kpi valor={dinheiro(tc.pagoLiquido)} rotulo="Total já pago no contrato" />
      </div>

      <TituloSecao
        acao={
          daSemana.some((l) => l.status === 'rascunho') && (
            <Botao variante="escuro" icone={Lock} onClick={() => setConfirmar(true)}>
              Fechar semana e enviar
            </Botao>
          )
        }
      >
        Lançamentos da semana
      </TituloSecao>
      <Cartao>
        {daSemana.length ? (
          <div className="divide-y divide-black/5">
            {daSemana.map((l) => (
              <LinhaLancamento key={l.id} l={l} onAbrir={() => setAberto(l.id)} />
            ))}
          </div>
        ) : (
          <Vazio
            icone={CalendarCheck}
            titulo="Nada lançado nesta semana ainda"
            texto="Lance os gastos conforme acontecem: mão de obra, material, serviço medido, locação. Na hora do corte, feche a semana."
            acao={
              !encerrada && (
                <Botao variante="primario" icone={Plus} onClick={() => setForm({ aberto: true, editando: null })}>
                  Novo lançamento
                </Botao>
              )
            }
          />
        )}
      </Cartao>

      <DetalheLancamento id={aberto} onFechar={() => setAberto(null)} onEditar={abrirEdicao} />
      {form.aberto && <FormLancamento key={form.editando?.id ?? 'novo'} aberto contratoId={contrato.id} editando={form.editando} onFechar={() => setForm({ aberto: false, editando: null })} />}

      <Modal
        aberto={confirmar}
        onFechar={() => setConfirmar(false)}
        titulo="Fechar a semana?"
        rodape={
          <>
            <Botao variante="fantasma" onClick={() => setConfirmar(false)}>
              Cancelar
            </Botao>
            <Botao
              variante="primario"
              icone={Lock}
              onClick={() => {
                dados.fecharSemana(contrato.id, semana)
                setConfirmar(false)
              }}
            >
              Fechar e enviar {dinheiro(t.rascunho)}
            </Botao>
          </>
        }
      >
        <p className="text-[15px]">
          {(() => {
            const n = daSemana.filter((l) => l.status === 'rascunho').length
            return n === 1 ? (
              <>
                O <b>lançamento</b> da semana {fmtSemana(semana)} vai para a análise da AL e não poderá mais ser editado, a não ser que a AL peça ajuste.
              </>
            ) : (
              <>
                Os <b>{n} lançamentos</b> da semana {fmtSemana(semana)} vão para a análise da AL e não poderão mais ser editados, a não ser que a AL peça ajuste.
              </>
            )
          })()}
        </p>
        <p className="text-sm text-grafite-500 mt-3">Novos gastos lançados depois disso entram na semana seguinte.</p>
      </Modal>
    </div>
  )
}
