import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { LinearProgress } from '@mui/material';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ComemoracaoProvider } from './components/ui/Comemoracao';
import { PessoaProvider } from './contexts/PessoaContext';
import { AvisosProvider } from './contexts/AvisosContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginView } from './views/Login';

const Home = lazy(() => import('./views/Home').then((m) => ({ default: m.Home })));
const GestaoCartao = lazy(() => import('./views/GestaoCartao').then((m) => ({ default: m.GestaoCartao })));
const GestaoFinanceira = lazy(() => import('./views/GestaoFinanceira').then((m) => ({ default: m.GestaoFinanceira })));
const Energia = lazy(() => import('./views/Energia').then((m) => ({ default: m.EnergiaWithProvider })));
const ArCondicionado = lazy(() => import('./views/ArCondicionado').then((m) => ({ default: m.ArCondicionadoView })));
const Pessoas = lazy(() => import('./views/Pessoa').then((m) => ({ default: m.PessoaView })));
const Crescimento = lazy(() => import('./modulos/crescimento/telas').then((m) => ({ default: m.CrescimentoView })));
const Servidor = lazy(() => import('./views/Servidor').then((m) => ({ default: m.ServidorView })));
const Passagens = lazy(() => import('./views/Passagens').then((m) => ({ default: m.PassagensView })));
const Veiculos = lazy(() => import('./views/Veiculos').then((m) => ({ default: m.VeiculosView })));
const Precos = lazy(() => import('./views/Precos').then((m) => ({ default: m.PrecosView })));
const Cartoes = lazy(() => import('./views/Cartoes').then((m) => ({ default: m.CartoesView })));
const Agenda = lazy(() => import('./views/Agenda').then((m) => ({ default: m.AgendaView })));
const Mais = lazy(() => import('./views/Mais').then((m) => ({ default: m.MaisView })));

function RotaProtegida() {
  const { usuario } = useAuth();
  const location = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ de: location.pathname }} />;
  return (
    <PessoaProvider key={usuario.id}>
      <AvisosProvider>
        <ComemoracaoProvider>
          <Layout>
            <Suspense fallback={<LinearProgress aria-label="Carregando página" />}>
              <Outlet />
            </Suspense>
          </Layout>
        </ComemoracaoProvider>
      </AvisosProvider>
    </PessoaProvider>
  );
}

function SoAdmin({ children }: Readonly<{ children: ReactNode }>) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginView />} />
          <Route element={<RotaProtegida />}>
            <Route path="/" element={<Home />} />
            <Route path="/gestao-cartao" element={<GestaoCartao />} />
            <Route path="/gestao-financeira" element={<GestaoFinanceira />} />
            <Route
              path="/energia"
              element={
                <SoAdmin>
                  <Energia />
                </SoAdmin>
              }
            />
            <Route
              path="/ar-condicionado"
              element={
                <SoAdmin>
                  <ArCondicionado />
                </SoAdmin>
              }
            />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/mais" element={<Mais />} />
            <Route path="/crescimento" element={<Crescimento />} />
            <Route
              path="/pessoa"
              element={
                <SoAdmin>
                  <Pessoas />
                </SoAdmin>
              }
            />
            <Route
              path="/cartoes"
              element={
                <SoAdmin>
                  <Cartoes />
                </SoAdmin>
              }
            />
            <Route
              path="/servidor"
              element={
                <SoAdmin>
                  <Servidor />
                </SoAdmin>
              }
            />
            <Route
              path="/passagens"
              element={
                <SoAdmin>
                  <Passagens />
                </SoAdmin>
              }
            />
            <Route
              path="/precos"
              element={
                <SoAdmin>
                  <Precos />
                </SoAdmin>
              }
            />
            <Route
              path="/carros"
              element={
                <SoAdmin>
                  <Veiculos />
                </SoAdmin>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ErrorBoundary>
  );
}
