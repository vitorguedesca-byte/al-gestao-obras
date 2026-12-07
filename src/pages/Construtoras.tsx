import { Link } from 'react-router'
import { Building2, ChevronRight } from 'lucide-react'
import { useStore } from '../store/store'
import { semanaEmFoco, statusSemana, totaisContrato } from '../lib/calculos'
import { fmtSemana } from '../lib/datas'
import { dinheiro } from '../lib/formato'
import { CabecalhoPagina, Cartao, IconeTile } from '../components/ui'
import { SeloSemana } from '../components/status'

export default function Construtoras() {
  const dados = useStore()
  // Contratos de obras em andamento primeiro; os de obras encerradas vão para o fim.
  const encerrada = (obraId: string) => Number(!!dados.obras.find((o) => o.id === obraId)?.encerrada)
  const contratos = [...dados.contratos].sort((a, b) => encerrada(a.obraId) - encerrada(b.obraId))
  return (
    <div>
      <CabecalhoPagina titulo="Construtoras" subtitulo="Contratos em que a AL contrata a obra. Cada construtora lança os gastos da semana pelo próprio acesso." />
      <div className="grid md:grid-cols-2 gap-4">
        {contratos.map((c) => {
          const construtora = dados.construtoras.find((x) => x.id === c.construtoraId)!
          const obra = dados.obras.find((o) => o.id === c.obraId)!
          const t = totaisContrato(dados, c.id)
          const ultima = semanaEmFoco(dados, c.id)
          const emAnalise = dados.lancamentos.filter((l) => l.contratoId === c.id && l.status === 'enviado').length
          return (
            <Link key={c.id} to={`/construtoras/${c.id}`} className="block group">
              <Cartao className="p-4 h-full group-hover:border-ouro-500/60 transition-colors">
                <div className="flex items-start gap-3">
                  <IconeTile icone={Building2} cor="grafite" tamanho="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-lg leading-tight">{construtora.nome}</div>
                    <div className="text-sm text-grafite-500">
                      {obra.nome}
                      {obra.encerrada && <span className="ml-1.5 rounded bg-preenchimento px-1.5 py-0.5 text-[11px] font-bold uppercase text-grafite-700">Obra encerrada</span>}
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-grafite-300 group-hover:text-grafite-700" />
                </div>
                {ultima && (
                  <div className="flex flex-wrap items-center gap-2 mt-4 text-sm">
                    <span className="text-grafite-500">Semana {fmtSemana(ultima)}</span>
                    <SeloSemana status={statusSemana(dados, c.id, ultima)} />
                  </div>
                )}
                <dl className="grid grid-cols-3 gap-2 mt-3 text-sm">
                  <div>
                    <dt className="text-grafite-500 text-xs">Em análise</dt>
                    <dd className="font-semibold text-blue-700">
                      {dinheiro(t.emAnalise)}
                      {emAnalise > 0 && <span className="text-xs text-grafite-500 font-normal"> · {emAnalise}</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-grafite-500 text-xs">A pagar</dt>
                    <dd className="font-semibold text-emerald-800">{dinheiro(t.aPagarLiquido)}</dd>
                  </div>
                  <div>
                    <dt className="text-grafite-500 text-xs">Saldo</dt>
                    <dd className="font-semibold">{dinheiro(t.saldo)}</dd>
                  </div>
                </dl>
              </Cartao>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
