import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react'
import type { Apontamento } from '../types'
import { useStore } from '../store/store'
import { apuracao } from '../lib/calculos'
import { diasDaSemana, fmt, fmtSemana, hoje, inicioSemana, somarDias } from '../lib/datas'
import { baixarArquivo, csv, dinheiro, numero } from '../lib/formato'
import { Abas, Aviso, Botao, CabecalhoPagina, Campo, Cartao, cx, Entrada, Modal } from '../components/ui'

function GradeDias({ semana, aps }: { semana: string; aps: Apontamento[] }) {
  return (
    <div className="flex gap-0.5">
      {diasDaSemana(semana).map((d) => {
        const a = aps.find((x) => x.data === d)
        const cor = !a ? 'bg-grafite-300/30 text-grafite-500' : a.presenca === 'presente' ? 'bg-emerald-600 text-white' : a.presenca === 'meia' ? 'bg-ouro-500 text-grafite-950' : 'bg-red-600 text-white'
        return (
          <span key={d} title={`${fmt(d, 'EEE dd/MM')}: ${a ? a.presenca : 'sem apontamento'}${a?.horasExtras ? ` + ${a.horasExtras}h extra` : ''}`} className={cx('grid place-items-center size-6 rounded text-[10px] font-bold uppercase', cor)}>
            {fmt(d, 'EEEEE')}
          </span>
        )
      })}
    </div>
  )
}

export default function Apuracao() {
  const dados = useStore()
  const atual = inicioSemana(hoje(), dados.config)
  const [semana, setSemana] = useState(atual)
  const [aba, setAba] = useState<'diarista' | 'clt'>('diarista')
  const [vale, setVale] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  const linhas = dados.funcionarios
    .filter((f) => f.tipo === aba)
    .map((f) => apuracao(dados, f.id, semana))
    .filter((a) => a.apontamentos.length > 0 || a.funcionario.ativo)
    .sort((a, b) => a.funcionario.nome.localeCompare(b.funcionario.nome))

  const totalLiquido = linhas.reduce((a, l) => a + l.liquido, 0)
  const aPagar = linhas.filter((l) => !l.pagamento && l.liquido > 0)

  const exportarCLT = () => {
    const cab = ['Nome', 'Função', 'Obra', 'Dias trabalhados', 'Presenças', 'Meias diárias', 'Faltas', 'Horas extras']
    const corpo = linhas.map((l) => [
      l.funcionario.nome,
      l.funcionario.funcao,
      dados.obras.find((o) => o.id === l.funcionario.obraId)?.nome ?? '',
      l.diasTrabalhados,
      l.presencas,
      l.meias,
      l.faltas,
      l.horasExtras,
    ])
    const conteudo = csv([cab, ...corpo])
    if (import.meta.env.VITE_ARTIFACT) {
      navigator.clipboard
        .writeText(conteudo)
        .then(() => setCopiado(true))
        .catch(() => setCopiado(false))
      window.setTimeout(() => setCopiado(false), 2500)
    } else baixarArquivo(`horas-clt-${semana}.csv`, conteudo)
  }

  return (
    <div>
      <CabecalhoPagina
        titulo="Apuração semanal"
        subtitulo="Fechamento da equipe própria na sexta: diaristas a pagar e horas dos CLT para a contabilidade."
        acoes={
          <div className="flex items-center gap-1">
            <Botao variante="secundario" icone={ChevronLeft} onClick={() => setSemana(somarDias(semana, -7))} aria-label="Semana anterior" />
            <span className="px-3 font-semibold min-w-36 text-center">
              {fmtSemana(semana)}
              {semana === atual && <span className="block text-[11px] font-semibold uppercase text-ouro-700">semana atual</span>}
            </span>
            <Botao variante="secundario" icone={ChevronRight} disabled={semana >= atual} onClick={() => setSemana(somarDias(semana, 7))} aria-label="Próxima semana" />
          </div>
        }
      />
      <Abas
        abas={[
          { id: 'diarista', rotulo: 'Diaristas · a pagar' },
          { id: 'clt', rotulo: 'CLT · horas' },
        ]}
        ativa={aba}
        onMudar={setAba}
      />

      {aba === 'diarista' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="text-sm text-grafite-500">
              Diária × dias trabalhados + horas extras ({dados.config.heDiaristaPct}% sobre o valor-hora) − vales.
            </div>
            <div className="text-sm">
              Total da semana: <b className="text-lg">{dinheiro(totalLiquido)}</b>
              {aPagar.length > 0 && <span className="text-grafite-500"> · {aPagar.length} a pagar</span>}
            </div>
          </div>
          <Cartao className="overflow-x-auto">
            <table className="w-full text-sm min-w-[860px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-grafite-500 border-b border-black/10">
                  <th className="px-4 py-2.5 font-semibold min-w-48">Diarista</th>
                  <th className="px-2 py-2.5 font-semibold">Semana</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Dias</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Diárias</th>
                  <th className="px-2 py-2.5 font-semibold text-right">H. extra</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Vales</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Líquido</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {linhas.map((l) => (
                  <tr key={l.funcionario.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold">{l.funcionario.nome}</div>
                      <div className="text-xs text-grafite-500">
                        {l.funcionario.funcao} · {dinheiro(l.funcionario.diaria ?? 0)}/dia
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <GradeDias semana={semana} aps={l.apontamentos} />
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold">{numero(l.diasTrabalhados)}</td>
                    <td className="px-2 py-2.5 text-right">{dinheiro(l.valorDias)}</td>
                    <td className="px-2 py-2.5 text-right">{l.horasExtras ? `${l.horasExtras}h · ${dinheiro(l.valorHE)}` : '—'}</td>
                    <td className="px-2 py-2.5 text-right">{l.totalVales ? <span className="text-red-700">− {dinheiro(l.totalVales)}</span> : '—'}</td>
                    <td className="px-2 py-2.5 text-right font-bold">{dinheiro(l.liquido)}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        {!l.pagamento && (
                          <Botao tamanho="sm" variante="fantasma" icone={Plus} onClick={() => setVale(l.funcionario.id)}>
                            Vale
                          </Botao>
                        )}
                        {l.pagamento ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-grafite-900 text-white text-xs font-semibold px-2.5 py-1">
                            <Check className="size-3.5" /> Pago
                          </span>
                        ) : (
                          <Botao tamanho="sm" variante="primario" disabled={l.liquido <= 0} onClick={() => dados.pagarEquipe(l.funcionario.id, semana, l.liquido)}>
                            Marcar pago
                          </Botao>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
          <div className="mt-4">
            <Aviso icone={undefined}>
              <b>Atenção ao diarista habitual:</b> quem trabalha toda semana para a AL, com horário e chefia, pode ser reconhecido como empregado. Vale revisar com o contador.
            </Aviso>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="text-sm text-grafite-500">Apontamento gerencial por obra. A folha e o ponto oficial continuam com a contabilidade.</div>
            <Botao icone={Download} onClick={exportarCLT}>
              {import.meta.env.VITE_ARTIFACT ? (copiado ? 'Copiado: cole na planilha' : 'Copiar para a contabilidade') : 'Exportar para a contabilidade'}
            </Botao>
          </div>
          <Cartao className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-grafite-500 border-b border-black/10">
                  <th className="px-4 py-2.5 font-semibold">Funcionário</th>
                  <th className="px-2 py-2.5 font-semibold">Semana</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Dias</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Meias</th>
                  <th className="px-2 py-2.5 font-semibold text-right">Faltas</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Horas extras</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {linhas.map((l) => (
                  <tr key={l.funcionario.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold">{l.funcionario.nome}</div>
                      <div className="text-xs text-grafite-500">{l.funcionario.funcao}</div>
                    </td>
                    <td className="px-2 py-2.5">
                      <GradeDias semana={semana} aps={l.apontamentos} />
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold">{numero(l.diasTrabalhados)}</td>
                    <td className="px-2 py-2.5 text-right">{l.meias || '—'}</td>
                    <td className={cx('px-2 py-2.5 text-right', l.faltas > 0 && 'text-red-700 font-semibold')}>{l.faltas || '—'}</td>
                    <td className="px-4 py-2.5 text-right">{l.horasExtras ? `${l.horasExtras}h` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
        </>
      )}
      {vale && <ModalVale funcionarioId={vale} semana={semana} onFechar={() => setVale(null)} />}
    </div>
  )
}

function ModalVale({ funcionarioId, semana, onFechar }: { funcionarioId: string; semana: string; onFechar: () => void }) {
  const dados = useStore()
  const f = dados.funcionarios.find((x) => x.id === funcionarioId)!
  const padrao = hoje() > somarDias(semana, 6) ? somarDias(semana, 6) : hoje()
  const [valor, setValor] = useState('')
  const [data, setData] = useState(padrao)
  const [descricao, setDescricao] = useState('Vale (adiantamento)')
  const n = Number(valor.replace(',', '.'))
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={`Vale para ${f.nome.split(' ')[0]}`}
      rodape={
        <>
          <Botao variante="fantasma" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao
            variante="primario"
            disabled={!(n > 0)}
            onClick={() => {
              dados.adicionarVale({ funcionarioId, data, valor: n, descricao })
              onFechar()
            }}
          >
            Lançar vale
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-grafite-500">O vale é descontado do pagamento da semana {fmtSemana(semana)}.</p>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Valor (R$)">
            <Entrada inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
          </Campo>
          <Campo rotulo="Data">
            <Entrada type="date" value={data} min={semana} max={somarDias(semana, 6)} onChange={(e) => setData(e.target.value)} />
          </Campo>
        </div>
        <Campo rotulo="Descrição">
          <Entrada value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </Campo>
      </div>
    </Modal>
  )
}
