import type { Metadata } from 'next'
import { NotFoundScene } from '@/components/not-found/not-found-scene'

export const metadata: Metadata = {
  title: 'Página no encontrada | Hult Prize at UNI',
}

export default function NotFound() {
  return <NotFoundScene />
}
