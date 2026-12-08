import type { ReactNode } from 'react'
import { BrowserRouter, HashRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router'
import type { Permissao } from './types'
import { usePermissoes, useStore, useUsuario } from './store/store'
import { ehExterno } from './lib/acesso'
import Layout, { rotaInicial } from './components/Layout'
import Entrar from './pages/Entrar'
import Resumo from './pages/Resumo'
import Construtoras from './pages/Construtoras'
import ContratoDetalhe from './pages/ContratoDetalhe'
import PortalSemana from './pages/PortalSemana'
import PortalHistorico from './pages/PortalHistorico'
import Equipe from './pages/Equipe'
import Apontamento from './pages/Apontamento'
import Apuracao from './pages/Apuracao'
import RdoLista from './pages/RdoLista'
import RdoEditar from './pages/RdoEditar'
import RdoRelatorio from './pages/RdoRelatorio'
import Obras from './pages/Obras'
import ObraEditar from './pages/ObraEditar'
import Maquinas from './pages/Maquinas'
import MaquinaDetalhe from './pages/MaquinaDetalhe'
import Configuracoes from './pages/Configuracoes'
import Usuarios from './pages/Usuarios'
import AceitarConvite from './pages/AceitarConvite'
import { Vazio } from './components/ui'
import { Lock } from 'lucide-react'

/** Só deixa abrir a tela quem está logado e tem a permissão (ou, no portal, quem é da construtora). */
function Exige({ pode, children }: { pode?: Permissao | 'portal'; children: ReactNode }) {
  const u = useUsuario()
  const permissoes = usePermissoes()
  const tabela = useStore((s) => s.permissoes)
  if (!u) return <Navigate to="/entrar" replace />
  const liberado = !pode || (pode === 'portal' ? ehExterno(u.perfil) : permissoes.has(pode))
  if (!liberado) return <Navigate to={rotaInicial(u, tabela)} replace />
  return children
}

function Inicio() {
  const u = useUsuario()
  const tabela = useStore((s) => s.permissoes)
  return <Navigate to={u ? rotaInicial(u, tabela) : '/entrar'} replace />
}

function SemAcesso() {
  return <Vazio icone={Lock} titulo="Nenhuma área liberada" texto="O seu perfil ainda não tem acesso a nenhuma tela. Fale com o administrador do sistema na AL." />
}

// No artifact do Claude a página roda num frame que não aceita endereços como /resumo: a navegação fica em memória.
// No GitHub Pages o servidor não conhece as rotas do app: a navegação vai depois do # (ex.: …/#/resumo).
const Roteador = import.meta.env.VITE_ARTIFACT ? MemoryRouter : import.meta.env.VITE_PAGES ? HashRouter : BrowserRouter

export default function App() {
  return (
    <Roteador>
      <Routes>
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/convite/:token" element={<AceitarConvite />} />
        <Route
          element={
            <Exige>
              <Layout />
            </Exige>
          }
        >
          <Route path="/resumo" element={<Exige pode="resumo"><Resumo /></Exige>} />
          <Route path="/painel" element={<Navigate to="/resumo" replace />} />
          <Route path="/construtoras" element={<Exige pode="construtoras"><Construtoras /></Exige>} />
          <Route path="/construtoras/:id" element={<Exige pode="construtoras"><ContratoDetalhe /></Exige>} />
          <Route path="/equipe" element={<Exige pode="equipe"><Equipe /></Exige>} />
          <Route path="/apuracao" element={<Exige pode="apuracao"><Apuracao /></Exige>} />
          <Route path="/obras" element={<Exige pode="obras"><Obras /></Exige>} />
          <Route path="/obras/nova" element={<Exige pode="obras"><ObraEditar /></Exige>} />
          <Route path="/obras/:id/editar" element={<Exige pode="obras"><ObraEditar /></Exige>} />
          <Route path="/usuarios" element={<Exige pode="usuarios"><Usuarios /></Exige>} />
          <Route path="/config" element={<Exige pode="config"><Configuracoes /></Exige>} />
          <Route path="/apontamento" element={<Exige pode="apontamento"><Apontamento /></Exige>} />
          <Route path="/rdo" element={<Exige pode="rdo"><RdoLista /></Exige>} />
          <Route path="/rdo/:id" element={<Exige pode="rdo"><RdoRelatorio /></Exige>} />
          <Route path="/rdo/:id/editar" element={<Exige pode="rdo"><RdoEditar /></Exige>} />
          <Route path="/maquinas" element={<Exige pode="maquinas"><Maquinas /></Exige>} />
          <Route path="/maquinas/:id" element={<Exige pode="maquinas"><MaquinaDetalhe /></Exige>} />
          <Route path="/portal" element={<Exige pode="portal"><PortalSemana /></Exige>} />
          <Route path="/portal/historico" element={<Exige pode="portal"><PortalHistorico /></Exige>} />
          <Route path="/sem-acesso" element={<SemAcesso />} />
        </Route>
        <Route path="*" element={<Inicio />} />
      </Routes>
    </Roteador>
  )
}
