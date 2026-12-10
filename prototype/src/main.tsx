import '@rede/design-system/styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/globals.css'
import { router } from './router'
import { PersonaProvider } from '@/context/PersonaContext'
import { ThemeProvider } from '@/context/ThemeContext'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
})

async function init() {
  // MSW is enabled in development only; imported lazily to keep production bundle clean
  if (import.meta.env.DEV) {
    const { worker } = await import('@/mocks/browser')
    await worker.start({
      onUnhandledRequest: 'bypass', // don't error on non-API requests (assets, HMR)
    })
  }

  const root = document.getElementById('root')
  if (root === null) throw new Error('Root element not found')

  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <PersonaProvider>
            <RouterProvider router={router} />
          </PersonaProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}

void init()
