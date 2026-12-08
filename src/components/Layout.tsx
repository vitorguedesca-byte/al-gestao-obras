import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  Banknote,
  Building2,
  CalendarCheck,
  ClipboardCheck,
  Ellipsis,
  FileText,
  HardHat,
  History,
  LayoutGrid,
  LogOut,
  Settings,
  Tractor,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Permissao, Usuario } from '../types'
import { useStore, useUsuario } from '../store/store'
import { ehExterno, permissoesDe } from '../lib/acesso'
import { iniciais } from '../lib/formato'
import { cx, Modal, type NomeCor } from './ui'

interface ItemNav {
  to: string
  rotulo: string
  curto?: string
  icone: LucideIcon
  cor: NomeCor
  grupo: string
}

/** Todas as áreas da AL, cada uma com a permissão que a abre. O menu de cada pessoa mostra só as dela. */
const AREAS_AL: (ItemNav & { pode: Permissao })[] = [
  { to: '/resumo', rotulo: 'Resumo', icone: LayoutGrid, cor: 'grafite', grupo: '', pode: 'resumo' },
  { to: '/construtoras', rotulo: 'Construtoras', icone: Building2, cor: 'azul', grupo: 'Financeiro', pode: 'construtoras' },
  { to: '/apuracao', rotulo: 'Apuração semanal', curto: 'Apuração', icone: Banknote, cor: 'teal', grupo: 'Financeiro', pode: 'apuracao' },
  { to: '/apontamento', rotulo: 'Apontamento', curto: 'Chamada', icone: ClipboardCheck, cor: 'verde', grupo: 'Canteiro', pode: 'apontamento' },
  { to: '/rdo', rotulo: 'RDO', icone: FileText, cor: 'laranja', grupo: 'Canteiro', pode: 'rdo' },
  { to: '/maquinas', rotulo: 'Máquinas', icone: Tractor, cor: 'marrom', grupo: 'Canteiro', pode: 'maquinas' },
  { to: '/equipe', rotulo: 'Equipe', icone: Users, cor: 'indigo', grupo: 'Cadastros', pode: 'equipe' },
  { to: '/obras', rotulo: 'Obras', icone: HardHat, cor: 'ouro', grupo: 'Cadastros', pode: 'obras' },
  { to: '/usuarios', rotulo: 'Usuários', icone: UserCog, cor: 'cinza', grupo: 'Cadastros', pode: 'usuarios' },
  { to: '/config', rotulo: 'Configurações', icone: Settings, cor: 'cinza', grupo: 'Cadastros', pode: 'config' },
]

const PORTAL: ItemNav[] = [
  { to: '/portal', rotulo: 'Minha semana', icone: CalendarCheck, cor: 'azul', grupo: '' },
  { to: '/portal/historico', rotulo: 'Histórico e pagamentos', curto: 'Histórico', icone: History, cor: 'teal', grupo: '' },
]

/** Ordem de preferência das áreas na barra de abas do celular (o resto fica em "Mais"). */
const PRIORIDADE_CELULAR = ['/resumo', '/construtoras', '/apontamento', '/maquinas', '/rdo', '/apuracao', '/obras', '/equipe', '/usuarios', '/config']

export function itensNav(u: Usuario, tabela: Parameters<typeof permissoesDe>[1]): ItemNav[] {
  if (ehExterno(u.perfil)) return PORTAL
  const pode = permissoesDe(u, tabela)
  return AREAS_AL.filter((i) => pode.has(i.pode))
}

/** Primeira tela de cada pessoa: a primeira área do menu dela. */
export const rotaInicial = (u: Usuario, tabela: Parameters<typeof permissoesDe>[1]) => itensNav(u, tabela)[0]?.to ?? '/sem-acesso'

export default function Layout() {
  const usuario = useUsuario()!
  const sair = useStore((s) => s.sair)
  const navigate = useNavigate()
  const [mais, setMais] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const tabela = useStore((s) => s.permissoes)
  const itens = itensNav(usuario, tabela)
  // Até 5 áreas cabem na barra; com mais que isso, ficam as 4 principais e o botão "Mais".
  const naBarra = itens.length <= 5 ? itens : [...itens].sort((a, b) => PRIORIDADE_CELULAR.indexOf(a.to) - PRIORIDADE_CELULAR.indexOf(b.to)).slice(0, 4)
  const temMais = itens.length > naBarra.length
  const grupos = [...new Set(itens.map((i) => i.grupo))]

  const trocar = () => {
    sair()
    navigate('/entrar')
  }

  return (
    <div className="min-h-dvh lg:pl-[268px]">
      {/* Barra lateral flutuante (computador) */}
      <aside className="hidden lg:flex fixed top-3 left-3 bottom-3 w-[244px] z-30 flex-col rounded-[22px] vidro-estrutura ring-1 ring-black/[0.06] shadow-[0_10px_30px_rgba(0,0,0,0.06)] print:hidden">
        <div className="px-5 pt-5 pb-4">
          <img src={`${import.meta.env.BASE_URL}logo-al.png`} alt="AL Empreendimentos" className="h-11 w-auto" />
        </div>
        <nav className="flex-1 overflow-y-auto px-2.5 pb-2" aria-label="Navegação principal">
          {grupos.map((g) => (
            <div key={g || 'topo'} className="mb-3">
              {g && <div className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-grafite-500">{g}</div>}
              {itens
                .filter((i) => i.grupo === g)
                .map((i) => (
                  <NavLink
                    key={i.to}
                    to={i.to}
                    end={i.to === '/portal'}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center gap-3 h-10 px-3 rounded-[11px] text-[14px] transition-[background-color,transform] duration-150 active:scale-[0.98]',
                        isActive ? 'bg-white font-semibold text-grafite-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)]' : 'text-grafite-800 hover:bg-white/50',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <i.icone className={cx('size-[18px] shrink-0', isActive ? 'text-ouro-600' : 'text-grafite-500')} strokeWidth={isActive ? 2.3 : 1.9} />
                        {i.rotulo}
                      </>
                    )}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="p-2.5">
          <div className="flex items-center gap-2.5 rounded-[14px] bg-white/60 p-2.5">
            <span className="grid place-items-center size-9 rounded-full bg-grafite-900 text-ouro-400 text-[13px] font-semibold shrink-0">{iniciais(usuario.nome)}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold truncate">{usuario.nome}</div>
              <div className="text-[11px] text-grafite-500 truncate">{usuario.cargo}</div>
            </div>
            <button onClick={trocar} className="grid place-items-center size-8 rounded-full hover:bg-black/5 text-grafite-700" aria-label="Trocar de perfil" title="Trocar de perfil">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Barra superior translúcida (celular) */}
      <header className="lg:hidden sticky top-0 z-30 vidro pt-[env(safe-area-inset-top)] print:hidden">
        <div className="flex items-center justify-between px-4 h-12">
          <img src={`${import.meta.env.BASE_URL}marca-al.png`} alt="AL Empreendimentos" className="h-5 w-auto" />
          <button onClick={trocar} className="flex items-center gap-2 active:scale-[0.96] transition-transform" aria-label="Trocar de perfil">
            <span className="text-[13px] text-grafite-500 hidden sm:block">{usuario.nome}</span>
            <span className="grid place-items-center size-8 rounded-full bg-grafite-900 text-ouro-400 text-[12px] font-semibold">{iniciais(usuario.nome)}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-32 lg:pb-12 print:p-0 print:max-w-none">
        <Outlet />
      </main>

      {/* Barra de abas flutuante (celular) */}
      <nav
        className="lg:hidden fixed z-30 inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] rounded-[30px] vidro ring-1 ring-black/[0.06] shadow-[0_10px_34px_rgba(0,0,0,0.14)] print:hidden"
        aria-label="Navegação principal"
      >
        <div className="flex p-1.5 gap-1">
          {naBarra.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.to === '/portal'}
              className={({ isActive }) =>
                cx(
                  'flex-1 flex flex-col items-center justify-center gap-0.5 h-[52px] rounded-[24px] text-[10px] font-semibold transition-[background-color,transform] duration-150 active:scale-[0.95]',
                  isActive ? 'bg-black/[0.06] text-grafite-900' : 'text-grafite-500',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <i.icone className={cx('size-[22px]', isActive && 'text-ouro-600')} strokeWidth={isActive ? 2.3 : 1.9} />
                  {i.curto ?? i.rotulo}
                </>
              )}
            </NavLink>
          ))}
          {temMais && (
            <button onClick={() => setMais(true)} className="flex-1 flex flex-col items-center justify-center gap-0.5 h-[52px] rounded-[24px] text-[10px] font-semibold text-grafite-500 active:scale-[0.95] transition-transform">
              <Ellipsis className="size-[22px]" strokeWidth={1.9} />
              Mais
            </button>
          )}
        </div>
      </nav>

      <Modal aberto={mais} onFechar={() => setMais(false)} titulo="Menu">
        <div className="rounded-[16px] bg-fundo overflow-hidden divide-y divide-separador">
          {itens.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === '/portal'} onClick={() => setMais(false)} className={({ isActive }) => cx('flex items-center gap-3 px-3.5 h-12 text-[15px]', isActive ? 'font-semibold bg-white' : 'active:bg-white')}>
              <i.icone className="size-[19px] text-grafite-700" strokeWidth={1.9} />
              {i.rotulo}
            </NavLink>
          ))}
        </div>
        <button onClick={trocar} className="mt-3 w-full h-12 rounded-[16px] bg-fundo text-[15px] text-red-700 font-medium flex items-center justify-center gap-2">
          <LogOut className="size-4" /> Trocar de perfil
        </button>
      </Modal>
    </div>
  )
}
