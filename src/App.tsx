import { useEffect, useState } from 'react';
import { StagePage } from './pages/StagePage';
import { ControlDeckPage } from './pages/ControlDeckPage';

const isControlRoute = () => {
  const { pathname, hash } = window.location;
  return pathname.replace(/\/+$/, '').endsWith('/control') || hash === '#control' || hash.startsWith('#/control');
};

/** `/` = clean 16:9 OBS Browser Source stage, `/control` (or `#control`) = host control deck. */
export function App() {
  const [control, setControl] = useState(isControlRoute);
  useEffect(() => {
    const on = () => setControl(isControlRoute());
    window.addEventListener('hashchange', on);
    window.addEventListener('popstate', on);
    return () => {
      window.removeEventListener('hashchange', on);
      window.removeEventListener('popstate', on);
    };
  }, []);
  return control ? <ControlDeckPage /> : <StagePage />;
}
