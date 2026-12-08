// Contador de acessos da demonstração no GitHub Pages.
// Usa o serviço gratuito Abacus (https://abacus.jasoncameron.dev), que só guarda números:
// nenhum dado de quem acessou sai do navegador. Fora do GitHub Pages não conta nada.

const BASE = 'https://abacus.jasoncameron.dev/hit/al-gestao-obras-vgc/'
const ATIVO = import.meta.env.VITE_PAGES

function contar(chave: string) {
  if (!ATIVO) return
  try {
    fetch(BASE + chave, { mode: 'cors', keepalive: true }).catch(() => {})
  } catch {
    /* sem rede: ignora */
  }
}

/** Uma visita por aba aberta (recarregar a página não conta de novo). */
export function contarVisita() {
  try {
    if (sessionStorage.getItem('al-visita-contada')) return
    sessionStorage.setItem('al-visita-contada', '1')
  } catch {
    /* armazenamento indisponível: conta assim mesmo */
  }
  contar('visitas')
}

/** Um login, separado por usuário de demonstração. */
export function contarLogin(usuarioId: string) {
  const conhecidos = ['u-escritorio', 'u-helena', 'u-fernando', 'u-camila', 'u-marcos', 'u-jose', 'u-ricardo', 'u-paulo', 'u-juliana']
  contar('login-' + (conhecidos.includes(usuarioId) ? usuarioId.replace(/^u-/, '') : 'outros'))
}
