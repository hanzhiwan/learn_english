import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './store';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { WordsPage } from './pages/WordsPage';
import { WordStudyPage } from './pages/WordStudyPage';
import { DictationPage } from './pages/DictationPage';
import { ReadingPage } from './pages/ReadingPage';
import { ReaderPage } from './pages/ReaderPage';
import { VocabPage } from './pages/VocabPage';
import { DialoguesPage } from './pages/DialoguesPage';
import { DialogueChatPage } from './pages/DialogueChatPage';
import { StatsPage } from './pages/StatsPage';
import { SettingsPage } from './pages/SettingsPage';

function AppShell() {
  const { loaded } = useStore();
  if (!loaded) {
    return <div className="app-loading">正在加载学习数据…</div>;
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="words" element={<WordsPage />} />
        <Route path="words/study" element={<WordStudyPage />} />
        <Route path="dictation" element={<DictationPage />} />
        <Route path="reading" element={<ReadingPage />} />
        <Route path="reading/:articleId" element={<ReaderPage />} />
        <Route path="vocab" element={<VocabPage />} />
        <Route path="dialogues" element={<DialoguesPage />} />
        <Route path="dialogues/:dialogueId" element={<DialogueChatPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </StoreProvider>
  );
}
