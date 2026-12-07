import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronRight, FileText, Plus } from 'lucide-react'
import { useStore, useUsuario } from '../store/store'
import { kpisRdo, numeroRdo } from '../lib/calculos'
import { fmt, hoje } from '../lib/datas'
import { numero } from '../lib/formato'
import { Botao, CabecalhoPagina, Campo, Cartao, cx, Entrada, Modal, Selecao, Vazio } from '../components/ui'

export default function RdoLista() {
  const dados = useStore()
  const usuario = useUsuario()!
  const navigate = useNavigate()
  const obras = dados.obras.filter((o) => o.modalidade === 'propria' && (usuario.perfil === 'admin' || usuario.obraIds?.includes(o.id)))
  const [novo, setNovo] = useState(false)
  const ativas = obras.filter((o) => !o.encerrada)
  const [obraId, setObraId] = useState(ativas[0]?.id ?? '')
  const [data, setData] = useState(hoje())
  const rdos = dados.rdos.filter((r) => obras.some((o) => o.id === r.obraId)).sort((a, b) => b.data.localeCompare(a.data) || b.numero - a.numero)
  const existente = dados.rdos.find((r) => r.obraId === obraId && r.data === data)

  return (
    <div>
      <CabecalhoPagina
        titulo="RDO · Relatório Diário de Obra"
        subtitulo="Preenchido no canteiro. O efetivo vem da chamada do dia; frota e diesel, do próprio RDO."
        acoes={
          <Botao variante="primario" icone={Plus} disabled={!ativas.length} onClick={() => setNovo(true)}>
            Novo RDO
          </Botao>
        }
      />
      <Cartao>
        {rdos.length ? (
          <div className="divide-y divide-black/5">
            {rdos.map((r) => {
              const k = kpisRdo(dados, r)
              const obra = dados.obras.find((o) => o.id === r.obraId)!
              return (
                <Link key={r.id} to={r.status === 'rascunho' ? `/rdo/${r.id}/editar` : `/rdo/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-fundo/60">
                  <span className="w-11 shrink-0 overflow-hidden rounded-[10px] bg-white ring-1 ring-black/[0.08] text-center shadow-[0_1px_2px_rgba(0,0,0,0.05)]" aria-hidden="true">
                    <span className="block bg-grafite-800 text-ouro-400 text-[9px] font-bold uppercase leading-[15px]">{fmt(r.data, 'EEE')}</span>
                    <span className="block text-[19px] font-semibold leading-[26px] text-grafite-900">{fmt(r.data, 'd')}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      RDO nº {numeroRdo(r)} <span className="font-normal text-grafite-500">· {obra.nome}</span>
                    </div>
                    <div className="text-xs text-grafite-500 mt-0.5">
                      {k.efetivo.total} colaboradores · {k.frotaMobilizada} máquinas · {numero(k.diesel)} L de diesel · {r.responsavel}
                    </div>
                  </div>
                  <span className={cx('rounded-full px-2 py-0.5 text-xs font-semibold', r.status === 'rascunho' ? 'bg-orange-50 text-orange-800' : 'bg-emerald-50 text-emerald-800')}>
                    {r.status === 'rascunho' ? 'Rascunho' : 'Concluído'}
                  </span>
                  <ChevronRight className="size-4 text-grafite-300" />
                </Link>
              )
            })}
          </div>
        ) : (
          <Vazio icone={FileText} titulo="Nenhum RDO ainda" />
        )}
      </Cartao>

      <Modal
        aberto={novo}
        onFechar={() => setNovo(false)}
        titulo="Novo RDO"
        rodape={
          <>
            <Botao variante="fantasma" onClick={() => setNovo(false)}>
              Cancelar
            </Botao>
            <Botao
              variante="primario"
              onClick={() => {
                const id = dados.criarRdo(obraId, data)
                navigate(`/rdo/${id}/editar`)
              }}
            >
              {existente ? 'Abrir o RDO deste dia' : 'Criar RDO'}
            </Botao>
          </>
        }
      >
        <div className="space-y-4">
          <Campo rotulo="Obra">
            <Selecao value={obraId} onChange={(e) => setObraId(e.target.value)}>
              {ativas.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </Selecao>
          </Campo>
          <Campo rotulo="Data" dica={existente ? 'Já existe um RDO desta obra neste dia.' : undefined}>
            <Entrada type="date" value={data} max={hoje()} onChange={(e) => setData(e.target.value)} />
          </Campo>
        </div>
      </Modal>
    </div>
  )
}
