import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight, FileWarning, Plus, Tractor, Truck, Wrench } from 'lucide-react'
import type { Equipamento } from '../types'
import { useStore, useUsuario } from '../store/store'
import { fmtLeitura, nomeMedidor, resumoMaquina, temAlerta, textoRestante } from '../lib/maquinas'
import { veObra, veTodasObras } from '../lib/acesso'
import { Abas, Botao, CabecalhoPagina, Cartao, COR, cx, Kpi, Vazio } from '../components/ui'
import { FormMaquina } from '../components/MaquinaForms'

export function IconeMaquina({ e, grande }: { e: Equipamento; grande?: boolean }) {
  const I = e.medidor === 'km' ? Truck : Tractor
  return (
    <span className={cx('grid place-items-center shrink-0', grande ? 'size-14 rounded-[15px]' : 'size-10 rounded-[11px]')} style={{ background: COR.grafite, color: COR.ouro }}>
      <I className={grande ? 'size-7' : 'size-5'} strokeWidth={2.1} />
    </span>
  )
}

export const Chip = ({ tom, children }: { tom: 'vermelho' | 'laranja' | 'verde' | 'cinza' | 'azul'; children: ReactNode }) => (
  <span
    className={cx(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 whitespace-nowrap',
      { vermelho: 'bg-red-50 text-red-700 ring-red-200', laranja: 'bg-orange-50 text-orange-800 ring-orange-200', verde: 'bg-emerald-50 text-emerald-800 ring-emerald-200', cinza: 'bg-fundo text-grafite-700 ring-black/5', azul: 'bg-blue-50 text-blue-700 ring-blue-200' }[tom],
    )}
  >
    {children}
  </span>
)

export default function Maquinas() {
  const dados = useStore()
  const usuario = useUsuario()!
  const [filtro, setFiltro] = useState<'todas' | 'alerta' | 'proprio' | 'locado'>('todas')
  const [nova, setNova] = useState(false)
  const permitidas = (e: Equipamento) => veObra(usuario, e.obraId)
  const todas = dados.equipamentos.filter(permitidas).map((e) => ({ e, r: resumoMaquina(dados, e) }))
  const ativas = todas.filter((x) => x.e.ativo)
  const peso = (x: (typeof todas)[number]) => (x.r.parada ? 0 : x.r.vencidas ? 1 : x.r.docsVencidos ? 2 : temAlerta(x.r) ? 3 : 4)
  const lista = todas
    .filter((x) => (filtro === 'alerta' ? x.e.ativo && temAlerta(x.r) : filtro === 'todas' ? true : x.e.propriedade === filtro))
    .sort((a, b) => Number(!a.e.ativo) - Number(!b.e.ativo) || peso(a) - peso(b) || a.e.nome.localeCompare(b.e.nome))

  const paradas = ativas.filter((x) => x.r.parada).length
  const vencidas = ativas.reduce((a, x) => a + x.r.vencidas, 0)
  const proximas = ativas.reduce((a, x) => a + x.r.proximas, 0)
  const docs = ativas.reduce((a, x) => a + x.r.docsVencidos + x.r.docsVencendo, 0)
  const docsVencidos = ativas.reduce((a, x) => a + x.r.docsVencidos, 0)

  return (
    <div>
      <CabecalhoPagina
        titulo="Máquinas e frota"
        subtitulo="Horímetro, manutenção preventiva e corretiva, documentos e locação."
        acoes={
          veTodasObras(usuario) && (
            <Botao variante="primario" icone={Plus} onClick={() => setNova(true)}>
              Nova máquina
            </Botao>
          )
        }
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <Kpi valor={ativas.length} rotulo="Máquinas ativas" detalhe={`${ativas.filter((x) => x.e.propriedade === 'proprio').length} próprias · ${ativas.filter((x) => x.e.propriedade === 'locado').length} locadas`} />
        <Kpi valor={paradas} rotulo="Paradas em manutenção" tom={paradas ? 'laranja' : 'neutro'} />
        <Kpi valor={vencidas} rotulo="Preventivas vencidas" tom={vencidas ? 'laranja' : 'neutro'} detalhe={`${proximas} vencem em breve`} />
        <Kpi valor={docs} rotulo="Documentos a renovar" tom={docs ? 'ouro' : 'neutro'} detalhe={`${docsVencidos} já vencidos`} />
      </div>

      <Abas
        abas={[
          { id: 'todas', rotulo: 'Todas' },
          { id: 'alerta', rotulo: 'Com alerta', contador: ativas.filter((x) => temAlerta(x.r)).length },
          { id: 'proprio', rotulo: 'Próprias' },
          { id: 'locado', rotulo: 'Locadas' },
        ]}
        ativa={filtro}
        onMudar={setFiltro}
      />

      <Cartao>
        {lista.length ? (
          <div className="divide-y divide-black/5">
            {lista.map(({ e, r }) => {
              const obra = dados.obras.find((o) => o.id === e.obraId)
              const operador = dados.funcionarios.find((f) => f.id === e.operadorIds[0])
              return (
                <Link key={e.id} to={`/maquinas/${e.id}`} className={cx('flex items-center gap-3 px-4 py-3 hover:bg-fundo/60', !e.ativo && 'opacity-50')}>
                  <IconeMaquina e={e} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-snug">
                      {e.nome} <span className="font-normal text-grafite-500">· {e.identificacao}</span>
                    </div>
                    <div className="text-xs text-grafite-500 mt-0.5">
                      {obra?.nome} · {e.propriedade === 'proprio' ? 'própria' : `locada (${e.locacao?.locadora})`}
                      {operador && <> · {operador.nome}</>}
                      {!e.ativo && <> · inativa</>}
                      {r.leitura && <span className="sm:hidden font-semibold text-grafite-800"> · {fmtLeitura(r.leitura.valor, e.medidor)}</span>}
                    </div>
                    {e.ativo && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {r.parada && (
                          <Chip tom="vermelho">
                            <Wrench className="size-3" /> Parada
                          </Chip>
                        )}
                        {r.pior ? (
                          r.pior.status === 'em_dia' ? (
                            <Chip tom="verde">Preventivas em dia</Chip>
                          ) : (
                            <Chip tom={r.pior.status === 'vencida' ? 'vermelho' : 'laranja'}>
                              {r.pior.plano.nome.replace(/ \(.*\)$/, '')}: {textoRestante(r.pior.restante, r.pior.plano.unidade)}
                            </Chip>
                          )
                        ) : (
                          <Chip tom="cinza">Sem plano preventivo</Chip>
                        )}
                        {(r.docsVencidos > 0 || r.docsVencendo > 0) && (
                          <Chip tom={r.docsVencidos ? 'vermelho' : 'laranja'}>
                            <FileWarning className="size-3" />
                            {r.docsVencidos ? `${r.docsVencidos} doc. vencido` : `${r.docsVencendo} doc. vencendo`}
                          </Chip>
                        )}
                        {r.locacaoAcabando && <Chip tom="laranja">Locação acaba em {r.fimLocacao} dias</Chip>}
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0 hidden sm:block">
                    <div className="font-bold">{r.leitura ? fmtLeitura(r.leitura.valor, e.medidor) : '—'}</div>
                    <div className="text-xs text-grafite-500">{nomeMedidor(e.medidor)}</div>
                  </div>
                  <ChevronRight className="size-4 text-grafite-300 shrink-0" />
                </Link>
              )
            })}
          </div>
        ) : (
          <Vazio icone={Tractor} titulo={filtro === 'alerta' ? 'Nenhuma máquina com alerta' : 'Nenhuma máquina'} />
        )}
      </Cartao>
      {nova && <FormMaquina onFechar={() => setNova(false)} />}
    </div>
  )
}
