import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Cloud, CloudRain, FileText, Pencil, Printer, Sun } from 'lucide-react'
import type { TurnoClima } from '../types'
import { useStore, useUsuario } from '../store/store'
import { veObra } from '../lib/acesso'
import { desempenhoFrentes, kpisRdo, numeroRdo } from '../lib/calculos'
import { fmtData } from '../lib/datas'
import { numero } from '../lib/formato'
import { Botao, Vazio } from '../components/ui'

function Faixa({ n, children }: { n: string; children: ReactNode }) {
  return (
    <div className="bg-[#efeff0] px-4 py-2.5 mt-6 mb-1 [print-color-adjust:exact] break-after-avoid">
      <h2 className="text-[15px] font-bold uppercase tracking-wide text-grafite-950">
        {n} | {children}
      </h2>
    </div>
  )
}

function Linha({ rotulo, valor }: { rotulo: ReactNode; valor: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-2.5 border-b border-black/[0.04] last:border-0">
      <span className="text-grafite-800">{rotulo}</span>
      <span className="font-bold text-right">{valor}</span>
    </div>
  )
}

const ICONE_TEMPO = { sol: Sun, nublado: Cloud, chuva: CloudRain }
const ROTULO_TEMPO = { sol: 'Sol', nublado: 'Nublado', chuva: 'Chuva' }
const SITUACAO = { operando: 'Operando', parado: 'Parado', manutencao: 'Manutenção' }

function Turno({ nome, t }: { nome: string; t: TurnoClima }) {
  const I = ICONE_TEMPO[t.tempo]
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <I className="size-6 text-ouro-600" />
      <div>
        <div className="font-semibold">{nome}</div>
        <div className="text-sm text-grafite-500">
          {ROTULO_TEMPO[t.tempo]} · {t.praticavel ? 'praticável' : <span className="text-red-700 font-semibold">impraticável</span>}
        </div>
      </div>
    </div>
  )
}

export default function RdoRelatorio() {
  const { id } = useParams()
  const dados = useStore()
  const usuario = useUsuario()!
  // RDO de obra fora do alcance do usuário responde como se não existisse.
  const rdo = dados.rdos.find((r) => r.id === id && veObra(usuario, r.obraId))
  if (!rdo) return <Vazio icone={FileText} titulo="RDO não encontrado" />
  const obra = dados.obras.find((o) => o.id === rdo.obraId)!
  const k = kpisRdo(dados, rdo)
  const frentes = desempenhoFrentes(dados, rdo.obraId, rdo.data)
  const servicos = dados.servicos.filter((s) => s.obraId === rdo.obraId)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 print:hidden">
        <Link to="/rdo" className="inline-flex items-center gap-1 text-sm text-grafite-500 hover:text-grafite-900">
          <ArrowLeft className="size-4" /> RDOs
        </Link>
        <div className="flex gap-2">
          <Link to={`/rdo/${rdo.id}/editar`}>
            <Botao icone={Pencil}>Editar</Botao>
          </Link>
          {!import.meta.env.VITE_ARTIFACT && (
            <Botao variante="escuro" icone={Printer} onClick={() => window.print()}>
              Imprimir / PDF
            </Botao>
          )}
        </div>
      </div>

      <article className="mx-auto max-w-3xl bg-white rounded-2xl border border-black/[0.06] shadow-sm p-5 sm:p-7 print:border-0 print:shadow-none print:p-0 print:max-w-none">
        <header className="bg-grafite-900 rounded-xl px-5 py-4 flex items-center justify-between gap-4 [print-color-adjust:exact]">
          <div>
            <div className="text-ouro-500 text-xl sm:text-2xl font-bold tracking-tight">AL EMPREENDIMENTOS</div>
            <div className="text-white text-xs sm:text-sm font-medium tracking-wide mt-0.5">DEPARTAMENTO DE ENGENHARIA</div>
          </div>
          <img src={`${import.meta.env.BASE_URL}marca-al-branco.png`} alt="" className="h-9 sm:h-11 w-auto" />
        </header>

        <h1 className="text-2xl font-semibold mt-6 text-grafite-950">RELATÓRIO DIÁRIO DE OBRA</h1>
        <div className="text-sm text-grafite-500 mt-3">
          RDO Nº {numeroRdo(rdo)} | {fmtData(rdo.data)}
        </div>
        <div className="h-1 w-2/5 bg-ouro-500 rounded-full mx-auto mt-4 [print-color-adjust:exact]" />
        <div className="text-lg font-semibold mt-5">
          Obra: {obra.tipoObra} <span className="font-normal text-grafite-500">· {obra.nome}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-4">
          {[
            [String(k.efetivo.total), 'Colaboradores'],
            [String(k.frotaMobilizada).padStart(2, '0'), 'Frota mobilizada'],
            [`${numero(k.diesel)} L`, 'Diesel abastecido'],
          ].map(([v, r]) => (
            <div key={r} className="bg-[#f1f2f4] rounded-xl px-3 sm:px-4 py-3 [print-color-adjust:exact]">
              <div className="text-2xl sm:text-3xl font-semibold text-grafite-950">{v}</div>
              <div className="text-xs sm:text-sm text-grafite-700 mt-1">{r}</div>
            </div>
          ))}
        </div>

        <Faixa n="01">Produção diária</Faixa>
        {servicos.map((s) => (
          <Linha key={s.id} rotulo={s.nome} valor={`${numero(rdo.producao[s.id] ?? 0)} ${s.unidade}`} />
        ))}

        <Faixa n="02">Desempenho operacional</Faixa>
        <div className="px-4 py-2 space-y-3">
          {frentes.map((f) => (
            <div key={f.frente}>
              <div className="flex justify-between text-[15px]">
                <span>{f.frente}</span>
                <span>{Math.round(f.pct * 100)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#e6e6e8] mt-1.5 overflow-hidden [print-color-adjust:exact]">
                <div className="h-full rounded-full bg-ouro-500" style={{ width: `${f.pct * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="text-xs text-grafite-500">Acumulado executado ÷ previsto de cada serviço da frente, até este dia.</p>
        </div>

        <Faixa n="03">Condições climáticas</Faixa>
        <div className="grid grid-cols-2">
          <Turno nome="Manhã" t={rdo.clima.manha} />
          <Turno nome="Tarde" t={rdo.clima.tarde} />
        </div>

        <Faixa n="04">Efetivo por função</Faixa>
        {k.efetivo.porFuncao.length ? k.efetivo.porFuncao.map(([f, n]) => <Linha key={f} rotulo={f} valor={n} />) : <p className="px-4 py-2.5 text-sm text-grafite-500">Chamada do dia não registrada.</p>}

        <Faixa n="05">Frota e equipamentos</Faixa>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-grafite-500">
              <th className="px-4 py-2 font-semibold">Equipamento</th>
              <th className="px-2 py-2 font-semibold">Situação</th>
              <th className="px-2 py-2 font-semibold text-right">Horas</th>
              <th className="px-2 py-2 font-semibold text-right">Leitura</th>
              <th className="px-4 py-2 font-semibold text-right">Diesel</th>
            </tr>
          </thead>
          <tbody>
            {rdo.frota.map((f) => {
              const e = dados.equipamentos.find((x) => x.id === f.equipamentoId)!
              return (
                <tr key={f.equipamentoId} className="border-t border-black/[0.04]">
                  <td className="px-4 py-2">
                    {e.nome} <span className="text-grafite-500">· {e.identificacao}</span>
                  </td>
                  <td className={f.status === 'operando' ? 'px-2 py-2' : 'px-2 py-2 text-orange-700 font-semibold'}>{SITUACAO[f.status]}</td>
                  <td className="px-2 py-2 text-right">{numero(f.horas)} h</td>
                  <td className="px-2 py-2 text-right text-grafite-500">{f.leituraFinal ? `${numero(f.leituraFinal)} ${e.medidor}` : '—'}</td>
                  <td className="px-4 py-2 text-right font-semibold">{numero(f.diesel)} L</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <Faixa n="06">Ocorrências</Faixa>
        <p className="px-4 py-2.5 text-[15px] whitespace-pre-line">{rdo.ocorrencias || 'Sem ocorrências.'}</p>
        {rdo.observacoes && <p className="px-4 pb-2.5 text-sm text-grafite-700 whitespace-pre-line">{rdo.observacoes}</p>}

        <footer className="mt-10 grid sm:grid-cols-2 gap-8 text-sm">
          <div>
            <div className="border-t border-grafite-900 pt-1.5 font-semibold">{rdo.responsavel}</div>
            <div className="text-grafite-500">Responsável pelo preenchimento</div>
          </div>
          <div>
            <div className="border-t border-grafite-900 pt-1.5 font-semibold">&nbsp;</div>
            <div className="text-grafite-500">Engenheiro responsável</div>
          </div>
        </footer>
      </article>
    </div>
  )
}
