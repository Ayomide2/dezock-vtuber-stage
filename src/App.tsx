import { useEffect, useState } from 'react';
import { StagePage } from './pages/StagePage';
import { ControlDeckPage } from './pages/ControlDeckPage';
import { PlaylistFlowchartPage } from './pages/PlaylistFlowchartPage';

type RouteId = 'stage' | 'control' | 'playlist';

const resolveRoute = (): RouteId => {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  if (path.endsWith('/control') || hash === '#control' || hash.startsWith('#/control')) {
    return 'control';
  }
  if (path.endsWith('/playlist') || hash === '#playlist' || hash.startsWith('#/playlist')) {
    return 'playlist';
  }
  return 'stage';
};

/**
 * `/` = clean 16:9 OBS Browser Source stage,
 * `/control` (or `#control`) = host control deck,
 * `/playlist` (or `#playlist`) = NYE 2027 DJ Set Flowchart.
 */
export function App() {
  const [route, setRoute] = useState<RouteId>(resolveRoute);
  useEffect(() => {
    const on = () => setRoute(resolveRoute());
    window.addEventListener('hashchange', on);
    window.addEventListener('popstate', on);
    return () => {
      window.removeEventListener('hashchange', on);
      window.removeEventListener('popstate', on);
    };
  }, []);
  if (route === 'control') return <ControlDeckPage />;
  if (route === 'playlist') return <PlaylistFlowchartPage />;
  return <StagePage />;
}
