import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { useReducedMotionPreference } from '../platform/useReducedMotion';
import { SplashScreen } from '../screens/SplashScreen';

// Lazy-loaded production application screens (TECH-STACK.md §11 bundle budget)
const HomeScreen = lazy(() =>
  import('../screens/HomeScreen').then((m) => ({ default: m.HomeScreen })),
);
const CpuSetupScreen = lazy(() =>
  import('../screens/CpuSetupScreen').then((m) => ({ default: m.CpuSetupScreen })),
);
const MultiplayerEntryScreen = lazy(() =>
  import('../screens/MultiplayerEntryScreen').then((m) => ({ default: m.MultiplayerEntryScreen })),
);
const CreateRoomScreen = lazy(() =>
  import('../screens/CreateRoomScreen').then((m) => ({ default: m.CreateRoomScreen })),
);
const JoinRoomScreen = lazy(() =>
  import('../screens/JoinRoomScreen').then((m) => ({ default: m.JoinRoomScreen })),
);
const WaitingLobbyScreen = lazy(() =>
  import('../screens/WaitingLobbyScreen').then((m) => ({ default: m.WaitingLobbyScreen })),
);
const MatchScreen = lazy(() =>
  import('../screens/MatchScreen').then((m) => ({ default: m.MatchScreen })),
);

// Development-only review workbenches — completely excluded from production builds
const DevFoundationWorkbench = import.meta.env.DEV
  ? lazy(() =>
      import('../screens/FoundationWorkbench').then((m) => ({ default: m.FoundationWorkbench })),
    )
  : null;
const DevCardDesignWorkbench = import.meta.env.DEV
  ? lazy(() =>
      import('../screens/CardDesignWorkbench').then((m) => ({ default: m.CardDesignWorkbench })),
    )
  : null;
const DevMobileCardPreview = import.meta.env.DEV
  ? lazy(() =>
      import('../screens/MobileCardPreview').then((m) => ({ default: m.MobileCardPreview })),
    )
  : null;
const DevArenaWorkbench = import.meta.env.DEV
  ? lazy(() => import('../screens/ArenaWorkbench').then((m) => ({ default: m.ArenaWorkbench })))
  : null;
const DevArenaLivePreview = import.meta.env.DEV
  ? lazy(() =>
      import('../screens/ArenaLivePreview').then((m) => ({ default: m.ArenaLivePreview })),
    )
  : null;
const DevAnimationWorkbench = import.meta.env.DEV
  ? lazy(() =>
      import('../screens/AnimationWorkbench').then((m) => ({ default: m.AnimationWorkbench })),
    )
  : null;

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-arena-bg text-sm text-text-secondary">
      Loading…
    </div>
  );
}

export function App() {
  const reducedMotion = useReducedMotionPreference();

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Production application routes */}
            <Route path="/" element={<SplashScreen />} />
            <Route path="/home" element={<HomeScreen />} />
            <Route path="/cpu" element={<CpuSetupScreen />} />
            <Route path="/multiplayer" element={<MultiplayerEntryScreen />} />
            <Route path="/create" element={<CreateRoomScreen />} />
            <Route path="/join" element={<JoinRoomScreen />} />
            <Route path="/lobby" element={<WaitingLobbyScreen />} />
            <Route path="/play" element={<MatchScreen />} />

            {/* Development-only M0/M1/M2 workbenches (tree-shaken out of production builds) */}
            {import.meta.env.DEV &&
            DevFoundationWorkbench &&
            DevCardDesignWorkbench &&
            DevMobileCardPreview &&
            DevArenaWorkbench &&
            DevArenaLivePreview &&
            DevAnimationWorkbench ? (
              <>
                <Route path="/dev/m0" element={<DevFoundationWorkbench />} />
                <Route path="/cards" element={<DevCardDesignWorkbench />} />
                <Route path="/cards/mobile-preview" element={<DevMobileCardPreview />} />
                <Route path="/arena" element={<DevArenaWorkbench />} />
                <Route path="/arena/live" element={<DevArenaLivePreview />} />
                <Route path="/dev/animations" element={<DevAnimationWorkbench />} />
              </>
            ) : null}

            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
  );
}
