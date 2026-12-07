import { useState } from 'react'
import { Plus, Users } from 'lucide-react'
import type { Funcionario } from '../types'
import { obrasPropriasAtivas } from '../lib/obras'
import { useStore } from '../store/store'
import { dinheiro, uid } from '../lib/formato'
import { Abas, Botao, CabecalhoPagina, Campo, Cartao, cx, Entrada, Modal, Selecao, Vazio } from '../components/ui'

export const SeloVinculo = ({ tipo }: { tipo: Funcionario['tipo'] }) => (
  <span className={cx('inline-flex rounded px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide', tipo === 'clt' ? 'bg-grafite-900 text-white' : 'bg-ouro-100 text-ouro-700')}>
    {tipo === 'clt' ? 'CLT' : 'Diarista'}
  </span>
)

export default function Equipe() {
  const dados = useStore()
  const [filtro, setFiltro] = useState<'todos' | 'clt' | 'diarista'>('todos')
  const [editando, setEditando] = useState<Funcionario | null>(null)
  const lista = dados.funcionarios.filter((f) => filtro === 'todos' || f.tipo === filtro).sort((a, b) => a.nome.localeCompare(b.nome))
  const novo = (): Funcionario => ({ id: uid(), nome: '', tipo: 'diarista', funcao: '', diaria: 150, obraId: obrasPropriasAtivas(dados)[0]?.id ?? '', ativo: true })
  const conta = (t: Funcionario['tipo']) => dados.funcionarios.filter((f) => f.tipo === t).length

  return (
    <div>
      <CabecalhoPagina
        titulo="Equipe própria"
        subtitulo="CLT e diaristas das obras que a AL executa."
        acoes={
          <Botao variante="primario" icone={Plus} onClick={() => setEditando(novo())}>
            Novo funcionário
          </Botao>
        }
      />
      <Abas
        abas={[
          { id: 'todos', rotulo: `Todos (${dados.funcionarios.length})` },
          { id: 'clt', rotulo: `CLT (${conta('clt')})` },
          { id: 'diarista', rotulo: `Diaristas (${conta('diarista')})` },
        ]}
        ativa={filtro}
        onMudar={setFiltro}
      />
      <Cartao>
        {lista.length ? (
          <div className="divide-y divide-black/5">
            {lista.map((f) => {
              const obra = dados.obras.find((o) => o.id === f.obraId)
              return (
                <button key={f.id} onClick={() => setEditando(f)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-fundo/60">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cx('font-semibold', !f.ativo && 'line-through text-grafite-500')}>{f.nome}</span>
                      <SeloVinculo tipo={f.tipo} />
                    </div>
                    <div className="text-xs text-grafite-500 mt-0.5">
                      {f.funcao} · {obra?.nome}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="font-semibold">{f.tipo === 'diarista' ? `${dinheiro(f.diaria ?? 0)}/dia` : `${dinheiro(f.salario ?? 0)}/mês`}</div>
                    <div className="text-xs text-grafite-500">{f.telefone}</div>
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <Vazio icone={Users} titulo="Ninguém cadastrado" />
        )}
      </Cartao>
      {editando && <FormFuncionario key={editando.id} inicial={editando} onFechar={() => setEditando(null)} />}
    </div>
  )
}

function FormFuncionario({ inicial, onFechar }: { inicial: Funcionario; onFechar: () => void }) {
  const dados = useStore()
  const [f, setF] = useState<Funcionario>(inicial)
  const existe = dados.funcionarios.some((x) => x.id === f.id)
  const valor = f.tipo === 'diarista' ? f.diaria : f.salario
  const valido = f.nome.trim().length > 2 && f.funcao.trim().length > 1 && (valor ?? 0) > 0
  const muda = <K extends keyof Funcionario>(k: K, v: Funcionario[K]) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={existe ? 'Editar funcionário' : 'Novo funcionário'}
      rodape={
        <>
          <Botao variante="fantasma" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao
            variante="primario"
            disabled={!valido}
            onClick={() => {
              dados.salvarFuncionario({ ...f, nome: f.nome.trim(), funcao: f.funcao.trim() })
              onFechar()
            }}
          >
            Salvar
          </Botao>
        </>
      }
    >
      <div className="space-y-4">
        <Campo rotulo="Nome completo">
          <Entrada value={f.nome} onChange={(e) => muda('nome', e.target.value)} autoFocus={!existe} />
        </Campo>
        <div>
          <span className="block text-sm font-medium text-grafite-700 mb-1.5">Vínculo</span>
          <div className="grid grid-cols-2 gap-2">
            {(['clt', 'diarista'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setF((x) => ({ ...x, tipo: t, diaria: t === 'diarista' ? (x.diaria ?? 150) : undefined, salario: t === 'clt' ? (x.salario ?? 2600) : undefined }))}
                className={cx('rounded-lg border px-3 py-2.5 text-left', f.tipo === t ? 'border-grafite-900 ring-1 ring-grafite-900' : 'border-grafite-300')}
              >
                <div className="font-semibold">{t === 'clt' ? 'CLT' : 'Diarista'}</div>
                <div className="text-xs text-grafite-500">{t === 'clt' ? 'Horas vão para a contabilidade' : 'Recebe as diárias na sexta'}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Função">
            <Entrada value={f.funcao} onChange={(e) => muda('funcao', e.target.value)} placeholder="Ex.: Servente" list="funcoes" />
            <datalist id="funcoes">
              {[...new Set(dados.funcionarios.map((x) => x.funcao))].map((fn) => (
                <option key={fn} value={fn} />
              ))}
            </datalist>
          </Campo>
          <Campo rotulo={f.tipo === 'diarista' ? 'Diária (R$)' : 'Salário (R$)'}>
            <Entrada
              type="number"
              min={0}
              step={10}
              value={valor ?? ''}
              onChange={(e) => (f.tipo === 'diarista' ? muda('diaria', Number(e.target.value)) : muda('salario', Number(e.target.value)))}
            />
          </Campo>
        </div>
        <Campo rotulo="Obra">
          <Selecao value={f.obraId} onChange={(e) => muda('obraId', e.target.value)}>
            {dados.obras
              .filter((o) => o.modalidade === 'propria' && (!o.encerrada || o.id === f.obraId))
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
          </Selecao>
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Telefone">
            <Entrada value={f.telefone ?? ''} onChange={(e) => muda('telefone', e.target.value)} inputMode="tel" />
          </Campo>
          <Campo rotulo="Chave PIX">
            <Entrada value={f.pix ?? ''} onChange={(e) => muda('pix', e.target.value)} />
          </Campo>
        </div>
        {existe && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.ativo} onChange={(e) => muda('ativo', e.target.checked)} className="size-4 accent-grafite-900" />
            Ativo (desmarque quando sair da obra)
          </label>
        )}
      </div>
    </Modal>
  )
}
