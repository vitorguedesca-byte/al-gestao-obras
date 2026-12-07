import type { Anexo } from '../types'
import { uid } from './formato'

/** Lê um arquivo escolhido pelo usuário. Fotos são reduzidas para caber no armazenamento do navegador. */
export async function lerAnexo(arquivo: File): Promise<Anexo> {
  if (!arquivo.type.startsWith('image/')) {
    return { id: uid(), nome: arquivo.name, tipo: arquivo.type === 'application/pdf' ? 'pdf' : 'outro' }
  }
  const url = URL.createObjectURL(arquivo)
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = erro
      i.src = url
    })
    const max = 1000
    const escala = Math.min(1, max / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * escala)
    canvas.height = Math.round(img.height * escala)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return { id: uid(), nome: arquivo.name, tipo: 'imagem', dataUrl: canvas.toDataURL('image/jpeg', 0.7) }
  } finally {
    URL.revokeObjectURL(url)
  }
}
