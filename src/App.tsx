import { Component, useEffect, useState, type ReactNode } from 'react';
import { Home } from './ui/Home';
import { Gallery } from './ui/Gallery';
import { ParentArea } from './ui/ParentArea';
import { EditorScreen, type StartSetup } from './ui/EditorScreen';
import { loadFonts } from './fonts';
import { askPersistent } from './storage/db';

type Screen =
  | { name: 'home'; picking?: boolean }
  | { name: 'gallery' }
  | { name: 'parent' }
  | { name: 'editor'; id: string; setup?: StartSetup };

class Catch extends Component<{ children: ReactNode; onHome: () => void }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="screen center">
        <div className="card msg">
          <h2>Oops, something went wrong</h2>
          <p>Your saved art is safe.</p>
          <button
            type="button"
            className="primary big"
            onClick={() => {
              this.setState({ err: false });
              this.props.onHome();
            }}
          >
            Go home
          </button>
        </div>
      </div>
    );
  }
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [screen, setScreenRaw] = useState<Screen>({ name: 'home' });

  useEffect(() => {
    loadFonts().finally(() => setReady(true));
    askPersistent();
  }, []);

  // The browser Back button returns to Home instead of leaving the app.
  const setScreen = (s: Screen) => {
    if (s.name !== 'home') history.pushState({ s: s.name }, '');
    setScreenRaw(s);
  };
  useEffect(() => {
    const onPop = () => setScreenRaw({ name: 'home' });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (!ready) return <div className="screen center loading">Getting the paints ready…</div>;

  const home = () => setScreenRaw({ name: 'home' });
  return (
    <Catch onHome={home}>
      {screen.name === 'home' && (
        <Home
          key={screen.picking ? 'pick' : 'home'}
          startPicking={screen.picking}
          onOpen={(id, setup) => setScreen({ name: 'editor', id, setup })}
          onGallery={() => setScreen({ name: 'gallery' })}
          onParent={() => setScreen({ name: 'parent' })}
        />
      )}
      {screen.name === 'gallery' && (
        <Gallery onOpen={(id) => setScreen({ name: 'editor', id })} onBack={home} onNew={() => setScreenRaw({ name: 'home', picking: true })} />
      )}
      {screen.name === 'parent' && <ParentArea onBack={home} onOpen={(id) => setScreen({ name: 'editor', id })} />}
      {screen.name === 'editor' && <EditorScreen key={screen.id} projectId={screen.id} setup={screen.setup} onExit={home} />}
    </Catch>
  );
}
