import { Link } from 'react-router'
import { HardHat, Pencil, Plus } from 'lucide-react'
import type { Obra } from '../types'
import { useStore } from '../store/store'
import { acumulado } from '../lib/calculos'
import { fmtData, hoje } from '../lib/datas'
import { dinheiro, numero } from '../lib/formato'
import { obraAtiva } from '../lib/obras'
import { ativo } from '../lib/acesso'
import { Barra, CabecalhoPagina, Cartao, cx, IconeTile, TituloSecao, Vazio } from '../components/ui'

const linkBotao = 'inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-medium whitespace-nowrap transition-[transform,background-color] duration-100 active:scale-[0.97]'

function CartaoObra({ o }: { o: Obra }) {
  const dados = useStore()
  const hj = hoje()
  const servicos = dados.servicos.filter((s) => s.obraId === o.id && s.previsto > 0)
  const contrato = dados.contratos.find((c) => c.obraId === o.id)
  const construtora = contrato && dados.construtoras.find((c) => c.id === contrato.construtoraId)
  const equipe = dados.funcionarios.filter((f) => f.obraId === o.id && f.ativo)
  const frota = dados.equipamentos.filter((e) => e.obraId === o.id && e.ativo)
  const encarregados = dados.usuarios.filter((u) => ativo(u) && u.perfil === 'encarregado_al' && u.obraIds?.includes(o.id))
  return (
    <Cartao className="p-4">
      <div className="flex flex-wrap items-start gap-3">
        <IconeTile icone={HardHat} cor="grafite" tamanho="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-lg leading-tight">{o.nome}</span>
            <span className={cx('rounded px-1.5 py-0.5 text-[11px] font-bold uppercase', o.modalidade === 'propria' ? 'bg-ouro-100 text-ouro-700' : 'bg-blue-50 text-blue-700')}>
              {o.modalidade === 'propria' ? 'AL executa' : 'Contratada'}
            </span>
          </div>
          <div className="text-sm text-grafite-500">
            {[o.tipoObra, o.local, `início ${fmtData(o.inicio)}`].filter(Boolean).join(' · ')}
          </div>
          {o.modalidade === 'propria' && (
            <div className="text-sm text-grafite-700 mt-0.5">{encarregados.length ? `Encarregado: ${encarregados.map((u) => u.nome).join(', ')}` : 'Sem encarregado: o escritório faz a chamada e o RDO'}</div>
          )}
        </div>
        {o.modalidade === 'propria' ? (
          <div className="text-sm text-right">
            <div>
              <b>{equipe.length}</b> na equipe
            </div>
            <div>
              <b>{frota.length}</b> máquinas
            </div>
          </div>
        ) : (
          contrato && (
            <div className="text-sm text-right">
              <div className="font-semibold">{construtora?.nome}</div>
              <div className="text-grafite-500">
                {contrato.modalidade === 'empreitada' ? 'Empreitada' : 'Administração'} · {dinheiro(contrato.valor)}
              </div>
            </div>
          )
        )}
      </div>
      {servicos.length > 0 && (
        <div className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-3">
          {servicos.map((s) => {
            const acum = acumulado(dados, s, hj)
            return (
              <div key={s.id}>
                <div className="flex justify-between text-sm">
                  <span>
                    {s.nome} <span className="text-grafite-500">· {s.frente}</span>
                  </span>
                  <span className="font-semibold">{Math.round((acum / s.previsto) * 100)}%</span>
                </div>
                <Barra pct={acum / s.previsto} className="mt-1" />
                <div className="text-xs text-grafite-500 mt-0.5">
                  {numero(acum)} de {numero(s.previsto)} {s.unidade}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {o.modalidade === 'propria' && !servicos.length && <p className="mt-3 text-sm text-grafite-500">Nenhum serviço previsto ainda. Cadastre em Editar para medir o avanço no RDO.</p>}
      <div className="flex flex-wrap justify-end gap-1.5 mt-4 pt-3 border-t border-separador">
        {contrato && (
          <Link to={`/construtoras/${contrato.id}`} className={cx(linkBotao, 'text-grafite-700 hover:bg-preenchimento')}>
            Ver contrato
          </Link>
        )}
        <Link to={`/obras/${o.id}/editar`} className={cx(linkBotao, 'bg-preenchimento text-grafite-900 hover:bg-black/[0.09]')}>
          <Pencil className="size-3.5" /> Editar
        </Link>
      </div>
    </Cartao>
  )
}

export default function Obras() {
  const obras = useStore((s) => s.obras)
  // Mais recentes primeiro: a obra recém-cadastrada aparece no topo.
  const ativas = obras.filter(obraAtiva).sort((a, b) => b.inicio.localeCompare(a.inicio))
  const encerradas = obras.filter((o) => !obraAtiva(o)).sort((a, b) => b.encerrada!.localeCompare(a.encerrada!))
  return (
    <div>
      <CabecalhoPagina
        titulo="Obras"
        subtitulo="Próprias (a AL executa) e contratadas (uma construtora executa)."
        acoes={
          <Link to="/obras/nova" className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-ouro-500 text-grafite-950 text-[14px] font-semibold whitespace-nowrap hover:bg-ouro-400 transition-[transform,background-color] duration-100 active:scale-[0.97]">
            <Plus className="size-[17px]" strokeWidth={2.2} /> Nova obra
          </Link>
        }
      />
      {ativas.length ? (
        <div className="space-y-4">
          {ativas.map((o) => (
            <CartaoObra key={o.id} o={o} />
          ))}
        </div>
      ) : (
        <Cartao>
          <Vazio icone={HardHat} titulo="Nenhuma obra em andamento" texto="Cadastre a primeira obra para começar a chamada, o RDO e os lançamentos das construtoras." />
        </Cartao>
      )}

      {encerradas.length > 0 && (
        <div className="mt-10">
          <TituloSecao>Encerradas</TituloSecao>
          <Cartao className="divide-y divide-separador">
            {encerradas.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{o.nome}</div>
                  <div className="text-[13px] text-grafite-500">
                    {o.modalidade === 'propria' ? 'AL executou' : 'Contratada'} · {fmtData(o.inicio)} a {fmtData(o.encerrada!)}
                  </div>
                </div>
                <Link to={`/obras/${o.id}/editar`} className={cx(linkBotao, 'bg-preenchimento text-grafite-900 hover:bg-black/[0.09]')}>
                  Abrir
                </Link>
              </div>
            ))}
          </Cartao>
        </div>
      )}
    </div>
  )
}
