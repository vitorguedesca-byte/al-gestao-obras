import { useState } from 'react'
import { History } from 'lucide-react'
import type { Lancamento } from '../types'
import { useContratoDoUsuario, useStore } from '../store/store'
import { Abas, CabecalhoPagina, Vazio } from '../components/ui'
import { ListaPagamentos, ListaSemanas, ResumoContrato } from '../components/Contrato'
import { DetalheLancamento, FormLancamento } from '../components/Lancamentos'

export default function PortalHistorico() {
  const dados = useStore()
  const contrato = useContratoDoUsuario()
  const [aba, setAba] = useState<'semanas' | 'pagamentos'>('semanas')
  const [aberto, setAberto] = useState<string | null>(null)
  const [editando, setEditando] = useState<Lancamento | null>(null)
  if (!contrato) return <Vazio icone={History} titulo="Nenhum contrato vinculado a este usuário" />
  const obra = dados.obras.find((o) => o.id === contrato.obraId)!
  return (
    <div>
      <CabecalhoPagina titulo="Histórico e pagamentos" subtitulo={obra.nome} />
      <ResumoContrato contrato={contrato} />
      <div className="mt-6">
        <Abas
          abas={[
            { id: 'semanas', rotulo: 'Semanas' },
            { id: 'pagamentos', rotulo: 'Pagamentos recebidos' },
          ]}
          ativa={aba}
          onMudar={setAba}
        />
        {aba === 'semanas' ? <ListaSemanas contratoId={contrato.id} onAbrir={setAberto} /> : <ListaPagamentos contratoId={contrato.id} />}
      </div>
      <DetalheLancamento
        id={aberto}
        onFechar={() => setAberto(null)}
        onEditar={(l) => {
          setAberto(null)
          setEditando(l)
        }}
      />
      {editando && <FormLancamento key={editando.id} aberto contratoId={contrato.id} editando={editando} onFechar={() => setEditando(null)} />}
    </div>
  )
}
