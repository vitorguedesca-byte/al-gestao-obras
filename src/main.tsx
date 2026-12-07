import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { contarVisita } from './lib/contador'

class ProtecaoErro extends Component<{ children: ReactNode }, { erro: Error | null }> {
  state = { erro: null as Error | null }
  static getDerivedStateFromError(erro: Error) {
    return { erro }
  }
  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div className="min-h-dvh grid place-items-center p-6 text-center">
        <div className="max-w-sm">
          <h1 className="text-xl font-bold">Algo deu errado nesta tela</h1>
          <p className="text-sm text-grafite-500 mt-2">{this.state.erro.message}</p>
          <div className="flex flex-col gap-2 mt-5">
            <button className="h-10 rounded-lg bg-ouro-500 font-semibold" onClick={() => location.reload()}>
              Recarregar
            </button>
            <button
              className="h-10 rounded-lg border border-grafite-300 text-sm"
              onClick={() => {
                try {
                  localStorage.removeItem('al-obras-mvp-v1')
                } catch {
                  /* armazenamento indisponível */
                }
                location.reload()
              }}
            >
              Apagar os dados deste navegador e recomeçar
            </button>
          </div>
        </div>
      </div>
    )
  }
}

contarVisita()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProtecaoErro>
      <App />
    </ProtecaoErro>
  </StrictMode>,
)
