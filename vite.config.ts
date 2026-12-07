import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// `vite build --mode artifact` gera a versão publicada como artifact do Claude:
// caminhos relativos, navegação em memória, sem service worker (o frame do artifact não permite).
// `vite build --mode pages` gera a versão do GitHub Pages, servida em https://<usuário>.github.io/<repositório>/:
// o caminho vem de BASE_PATH (o workflow usa o nome do repositório) e a navegação vai no endereço depois do #,
// para recarregar qualquer tela sem cair no 404 do GitHub.
export default defineConfig(({ mode }) => {
  const artifact = mode === 'artifact'
  const pages = mode === 'pages'
  const base = artifact ? './' : pages ? (process.env.BASE_PATH ?? '/al-gestao-obras/') : '/'
  return {
    base,
    define: { 'import.meta.env.VITE_ARTIFACT': JSON.stringify(artifact), 'import.meta.env.VITE_PAGES': JSON.stringify(pages) },
    build: artifact ? { outDir: 'dist-artifact', emptyOutDir: true } : undefined,
    plugins: [
      react(),
      tailwindcss(),
      !artifact &&
        VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['favicon.png', 'logo-al.png', 'logo-al-branco.png', 'marca-al-branco.png', 'marca-al.png'],
          manifest: {
            name: 'AL Empreendimentos · Gestão de Obras',
            short_name: 'AL Obras',
            description: 'Lançamentos da construtora, equipe, apontamento, RDO e máquinas.',
            lang: 'pt-BR',
            theme_color: '#2E2E2E',
            background_color: '#F5F5F7',
            display: 'standalone',
            start_url: base,
            scope: base,
            icons: [
              { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
        }),
    ],
  }
})
