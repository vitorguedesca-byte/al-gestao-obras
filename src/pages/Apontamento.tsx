import { useState } from 'react'
import { ClipboardList, Copy, Minus, Plus } from 'lucide-react'
import type { Presenca } from '../types'
import { useStore, useUsuario } from '../store/store'
import { fmt, hoje, somarDias } from '../lib/datas'
import { Botao, CabecalhoPagina, Cartao, cx, Entrada, Selecao, Vazio } from '../components/ui'
import { SeloVinculo } from './Equipe'

const OPCOES: { id: Presenca; rotulo: string; cor: string }[] = [
  { id: 'presente', rotulo: 'Presente', cor: 'bg-emerald-700 text-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]' },
  { id: 'meia', rotulo: '½ dia', cor: 'bg-ouro-500 text-grafite-950 shadow-[0_2px_6px_rgba(248,176,0,0.4)]' },
  { id: 'falta', rotulo: 'Falta', cor: 'bg-red-700 text-white shadow-[0_2px_6px_rgba(215,0,21,0.3)]' },
]

export default function Apontamento() {
  const dados = useStore()
  const usuario = useUsuario()!
  const obras = dados.obras.filter((o) => o.modalidade === 'propria' && !o.encerrada && (usuario.perfil === 'admin' || usuario.obraIds?.includes(o.id)))
  const [obraId, setObraId] = useState(obras[0]?.id ?? '')
  const [data, setData] = useState(hoje())
  const [aviso, setAviso] = useState('')
  if (!obras.length) return <Vazio icone={ClipboardList} titulo="Nenhuma obra própria vinculada" />

  const doDia = dados.apontamentos.filter((a) => a.data === data)
  const apontadosAqui = new Set(doDia.filter((a) => a.obraId === obraId).map((a) => a.funcionarioId))
  const equipe = dados.funcionarios
    .filter((f) => (f.obraId === obraId && f.ativo) || apontadosAqui.has(f.id))
    .sort((a, b) => (a.tipo === b.tipo ? a.funcao.localeCompare(b.funcao) || a.nome.localeCompare(b.nome) : a.tipo === 'clt' ? -1 : 1))
  const ap = (fid: string) => doDia.find((a) => a.funcionarioId === fid)
  const presentes = equipe.filter((f) => ap(f.id) && ap(f.id)!.presenca !== 'falta').length
  const faltas = equipe.filter((f) => ap(f.id)?.presenca === 'falta').length
  const semMarcar = equipe.filter((f) => !ap(f.id)).length

  const copiar = () => {
    const n = dados.copiarDiaAnterior(obraId, data)
    setAviso(n ? `${n} pessoas marcadas como presentes, igual ao último dia apontado. Ajuste quem faltou.` : 'Nada para copiar: todos já estão marcados ou não há dia anterior apontado.')
    setTimeout(() => setAviso(''), 5000)
  }

  return (
    <div>
      <CabecalhoPagina titulo="Apontamento do dia" subtitulo="A chamada da equipe. Alimenta o RDO e a apuração da sexta." />

      <Cartao className="p-4 mb-4">
        <div className="grid sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
          <label className="block">
            <span className="block text-sm font-medium text-grafite-700 mb-1">Obra</span>
            <Selecao value={obraId} onChange={(e) => setObraId(e.target.value)}>
              {obras.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </Selecao>
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-grafite-700 mb-1">Data</span>
            <div className="flex gap-1">
              <Botao variante="secundario" onClick={() => setData(somarDias(data, -1))} aria-label="Dia anterior">
                ‹
              </Botao>
              <Entrada type="date" value={data} max={hoje()} onChange={(e) => e.target.value && setData(e.target.value)} className="w-auto" />
              <Botao variante="secundario" disabled={data >= hoje()} onClick={() => setData(somarDias(data, 1))} aria-label="Próximo dia">
                ›
              </Botao>
            </div>
          </label>
          <Botao icone={Copy} onClick={copiar}>
            Copiar do dia anterior
          </Botao>
        </div>
        <div className="text-sm text-grafite-500 mt-3 first-letter:uppercase">{fmt(data, "EEEE, d 'de' MMMM")}</div>
      </Cartao>

      {aviso && <div className="mb-3 rounded-lg bg-grafite-900 text-white text-sm px-3 py-2">{aviso}</div>}

      <div className="grid grid-cols-3 gap-3 mb-4">
        <Cartao className="p-3 text-center">
          <div className="text-2xl font-bold text-emerald-700">{presentes}</div>
          <div className="text-xs text-grafite-500">presentes</div>
        </Cartao>
        <Cartao className="p-3 text-center">
          <div className="text-2xl font-bold text-red-700">{faltas}</div>
          <div className="text-xs text-grafite-500">faltas</div>
        </Cartao>
        <Cartao className="p-3 text-center">
          <div className="text-2xl font-bold">{semMarcar}</div>
          <div className="text-xs text-grafite-500">sem marcar</div>
        </Cartao>
      </div>

      <Cartao>
        {!equipe.length && <Vazio icone={ClipboardList} titulo="Ninguém da equipe nesta obra" texto="O escritório cadastra as pessoas em Equipe, escolhendo esta obra." />}
        <div className="divide-y divide-black/5">
          {equipe.map((f) => {
            const a = ap(f.id)
            return (
              <div key={f.id} className="px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1 basis-48">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{f.nome}</span>
                    <SeloVinculo tipo={f.tipo} />
                  </div>
                  <div className="text-xs text-grafite-500">{f.funcao}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5 p-[3px] rounded-[11px] bg-preenchimento" role="radiogroup" aria-label={`Presença de ${f.nome}`}>
                    {OPCOES.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => dados.marcarPresenca(f.id, obraId, data, a?.presenca === o.id ? null : o.id)}
                        role="radio"
                        aria-checked={a?.presenca === o.id}
                        className={cx('px-2.5 sm:px-3 h-9 rounded-[8px] text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.96]', a?.presenca === o.id ? o.cor : 'text-grafite-700 hover:text-grafite-900')}
                      >
                        {o.rotulo}
                      </button>
                    ))}
                  </div>
                  <div className={cx('flex items-center rounded-full bg-preenchimento h-[42px] px-1', (!a || a.presenca === 'falta') && 'opacity-30 pointer-events-none')}>
                    <button className="grid place-items-center size-8 rounded-full hover:bg-white active:scale-90 transition" aria-label="Menos hora extra" onClick={() => a && dados.marcarPresenca(f.id, obraId, data, a.presenca, Math.max(0, a.horasExtras - 1))}>
                      <Minus className="size-4" />
                    </button>
                    <span className="w-14 text-center text-sm">
                      <b>{a?.horasExtras ?? 0}h</b> <span className="text-grafite-500 text-xs">HE</span>
                    </span>
                    <button className="grid place-items-center size-8 rounded-full hover:bg-white active:scale-90 transition" aria-label="Mais hora extra" onClick={() => a && dados.marcarPresenca(f.id, obraId, data, a.presenca, Math.min(6, a.horasExtras + 1))}>
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Cartao>
    </div>
  )
}
