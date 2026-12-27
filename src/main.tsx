import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import '@fontsource/bebas-neue/400.css'
import './styles/index.css'
import { AppProvider } from './hooks/useApp'
import { DialogProvider, Empty, Skeleton } from './components/common/ui'
import { Layout } from './components/layout/Layout'
import Home from './pages/Home'

const About = lazy(() => import('./pages/About'))
const Skills = lazy(() => import('./pages/Skills'))
const Projects = lazy(() => import('./pages/Projects'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Explorer = lazy(() => import('./pages/Explorer'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Contact = lazy(() => import('./pages/Contact'))
const Login = lazy(() => import('./pages/Login'))
const Admin = lazy(() => import('./pages/Admin'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppProvider>
          <DialogProvider>
            <Layout render={(location) => (
              <Suspense fallback={<Skeleton />}>
                <Routes location={location}>
                  <Route path="/" element={<Home />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/skills" element={<Skills />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/projects/:id" element={<ProjectDetail />} />
                  <Route path="/explorer/:folderId?" element={<Explorer />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/admin/*" element={<Admin />} />
                  <Route path="*" element={<Empty title="Halaman tidak ditemukan"><Link className="btn" to="/">Ke Home</Link></Empty>} />
                </Routes>
              </Suspense>
            )} />
          </DialogProvider>
        </AppProvider>
      </BrowserRouter>
    </MotionConfig>
  </StrictMode>,
)
