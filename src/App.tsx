import type { ReactNode } from 'react'
import { BrowserRouter, HashRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router'
import type { Perfil } from './types'
import { useUsuario } from './store/store'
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

function Exige({ perfis, children }: { perfis: Perfil[]; children: ReactNode }) {
  const u = useUsuario()
  if (!u) return <Navigate to="/entrar" replace />
  if (!perfis.includes(u.perfil)) return <Navigate to={rotaInicial(u.perfil)} replace />
  return children
}

function Inicio() {
  const u = useUsuario()
  return <Navigate to={u ? rotaInicial(u.perfil) : '/entrar'} replace />
}

// No artifact do Claude a página roda num frame que não aceita endereços como /resumo: a navegação fica em memória.
// No GitHub Pages o servidor não conhece as rotas do app: a navegação vai depois do # (ex.: …/#/resumo).
const Roteador = import.meta.env.VITE_ARTIFACT ? MemoryRouter : import.meta.env.VITE_PAGES ? HashRouter : BrowserRouter

const AL: Perfil[] = ['admin']
const CAMPO: Perfil[] = ['admin', 'encarregado_al']
const TERCEIRO: Perfil[] = ['construtora']

export default function App() {
  return (
    <Roteador>
      <Routes>
        <Route path="/entrar" element={<Entrar />} />
        <Route
          element={
            <Exige perfis={['admin', 'encarregado_al', 'construtora']}>
              <Layout />
            </Exige>
          }
        >
          <Route path="/resumo" element={<Exige perfis={AL}><Resumo /></Exige>} />
          <Route path="/painel" element={<Navigate to="/resumo" replace />} />
          <Route path="/construtoras" element={<Exige perfis={AL}><Construtoras /></Exige>} />
          <Route path="/construtoras/:id" element={<Exige perfis={AL}><ContratoDetalhe /></Exige>} />
          <Route path="/equipe" element={<Exige perfis={AL}><Equipe /></Exige>} />
          <Route path="/apuracao" element={<Exige perfis={AL}><Apuracao /></Exige>} />
          <Route path="/obras" element={<Exige perfis={AL}><Obras /></Exige>} />
          <Route path="/obras/nova" element={<Exige perfis={AL}><ObraEditar /></Exige>} />
          <Route path="/obras/:id/editar" element={<Exige perfis={AL}><ObraEditar /></Exige>} />
          <Route path="/config" element={<Exige perfis={AL}><Configuracoes /></Exige>} />
          <Route path="/apontamento" element={<Exige perfis={CAMPO}><Apontamento /></Exige>} />
          <Route path="/rdo" element={<Exige perfis={CAMPO}><RdoLista /></Exige>} />
          <Route path="/rdo/:id" element={<Exige perfis={CAMPO}><RdoRelatorio /></Exige>} />
          <Route path="/rdo/:id/editar" element={<Exige perfis={CAMPO}><RdoEditar /></Exige>} />
          <Route path="/maquinas" element={<Exige perfis={CAMPO}><Maquinas /></Exige>} />
          <Route path="/maquinas/:id" element={<Exige perfis={CAMPO}><MaquinaDetalhe /></Exige>} />
          <Route path="/portal" element={<Exige perfis={TERCEIRO}><PortalSemana /></Exige>} />
          <Route path="/portal/historico" element={<Exige perfis={TERCEIRO}><PortalHistorico /></Exige>} />
        </Route>
        <Route path="*" element={<Inicio />} />
      </Routes>
    </Roteador>
  )
}
