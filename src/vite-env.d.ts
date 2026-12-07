/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** true na versão publicada como artifact do Claude */
  readonly VITE_ARTIFACT: boolean
  /** true na versão do GitHub Pages */
  readonly VITE_PAGES: boolean
}
