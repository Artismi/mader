import type { NextConfig } from 'next'
import path from 'path'

// L'app vive dentro il repo di Creative OS: la radice va fissata qui, altrimenti Next pesca
// middleware e instrumentation del progetto principale. Esportazione statica: gira offline,
// da qualunque cartella o dentro l'app desktop (Electron), senza server.
const root = path.resolve(__dirname)

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  turbopack: { root },
  outputFileTracingRoot: root,
  // l'editor ha migliaia di righe tipizzate a metà: il controllo dei tipi si fa con «npm run typecheck»
  typescript: { ignoreBuildErrors: true },
}

export default nextConfig
