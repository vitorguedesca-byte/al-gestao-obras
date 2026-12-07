import { useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import type { Config } from '../types'
import { useStore } from '../store/store'
import { NOMES_DIAS } from '../lib/datas'
import { Aviso, Botao, CabecalhoPagina, Campo, Cartao, Entrada, Modal, Selecao, TituloSecao } from '../components/ui'

function SelecaoDia({ valor, onMudar }: { valor: number; onMudar: (n: number) => void }) {
  return (
    <Selecao value={valor} onChange={(e) => onMudar(Number(e.target.value))}>
      {NOMES_DIAS.map((d, i) => (
        <option key={d} value={i}>
          {d.charAt(0).toUpperCase() + d.slice(1)}
        </option>
      ))}
    </Selecao>
  )
}

export default function Configuracoes() {
  const dados = useStore()
  const [c, setC] = useState<Config>(dados.config)
  const [salvo, setSalvo] = useState(false)
  const [restaurar, setRestaurar] = useState(false)
  const muda = <K extends keyof Config>(k: K, v: Config[K]) => {
    setSalvo(false)
    setC((x) => ({ ...x, [k]: v }))
  }

  return (
    <div className="max-w-3xl">
      <CabecalhoPagina titulo="Configurações" />
      <div className="mb-5">
        <Aviso>
          Estas regras respondem às perguntas que a AL ainda não respondeu (horário de corte, hora extra do diarista, quem aprova). Os valores atuais são suposições; ajuste quando a AL responder.
        </Aviso>
      </div>

      <TituloSecao numero="01">Semana da construtora</TituloSecao>
      <Cartao className="p-4 grid sm:grid-cols-2 gap-4">
        <Campo rotulo="A semana começa em" dica="Lançamentos entram na semana pela data em que são feitos.">
          <SelecaoDia valor={c.inicioSemana} onMudar={(n) => muda('inicioSemana', n)} />
        </Campo>
        <Campo rotulo="Dia do pagamento">
          <SelecaoDia valor={c.diaPagamento} onMudar={(n) => muda('diaPagamento', n)} />
        </Campo>
        <Campo rotulo="Dia do corte" dica="Depois do corte, o que for lançado vai para a semana seguinte.">
          <SelecaoDia valor={c.diaCorte} onMudar={(n) => muda('diaCorte', n)} />
        </Campo>
        <Campo rotulo="Horário do corte">
          <Entrada type="time" value={c.horaCorte} onChange={(e) => muda('horaCorte', e.target.value)} />
        </Campo>
        <Campo rotulo="Precisa da diretoria acima de (R$)" dica="Lançamentos acima deste valor ganham o aviso “diretoria”.">
          <Entrada type="number" min={0} step={500} value={c.limiteDiretoria} onChange={(e) => muda('limiteDiretoria', Number(e.target.value))} />
        </Campo>
      </Cartao>

      <div className="mt-6">
        <TituloSecao numero="02">Equipe própria</TituloSecao>
      </div>
      <Cartao className="p-4 grid sm:grid-cols-2 gap-4">
        <Campo rotulo="Horas de uma diária">
          <Entrada type="number" min={1} max={12} value={c.horasDia} onChange={(e) => muda('horasDia', Number(e.target.value))} />
        </Campo>
        <Campo rotulo="Acréscimo da hora extra do diarista (%)" dica="Sobre o valor-hora (diária ÷ horas da diária).">
          <Entrada type="number" min={0} max={200} step={10} value={c.heDiaristaPct} onChange={(e) => muda('heDiaristaPct', Number(e.target.value))} />
        </Campo>
      </Cartao>

      <div className="flex items-center gap-3 mt-5">
        <Botao
          variante="primario"
          icone={Save}
          onClick={() => {
            dados.salvarConfig(c)
            setSalvo(true)
          }}
        >
          Salvar regras
        </Botao>
        {salvo && <span className="text-sm text-emerald-700 font-semibold">Salvo.</span>}
      </div>

      <div className="mt-10">
        <TituloSecao numero="03">Demonstração</TituloSecao>
      </div>
      <Cartao className="p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-grafite-700 max-w-md">Os dados desta versão ficam salvos só neste navegador. Restaurar volta tudo ao exemplo inicial, com datas atualizadas para hoje.</p>
        <Botao variante="perigo" icone={RotateCcw} onClick={() => setRestaurar(true)}>
          Restaurar dados de exemplo
        </Botao>
      </Cartao>

      <Modal
        aberto={restaurar}
        onFechar={() => setRestaurar(false)}
        titulo="Restaurar dados de exemplo?"
        rodape={
          <>
            <Botao variante="fantasma" onClick={() => setRestaurar(false)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              onClick={() => {
                dados.restaurarDemo()
                setC(useStore.getState().config)
                setRestaurar(false)
              }}
            >
              Restaurar
            </Botao>
          </>
        }
      >
        <p>Tudo o que foi lançado, aprovado ou apontado neste navegador será apagado e substituído pelo exemplo inicial.</p>
      </Modal>
    </div>
  )
}
