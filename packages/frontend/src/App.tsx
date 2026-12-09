import { Provider } from "react-redux";
import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/features/layout";
import { EditorErrorBoundary } from "./features/editor/components/editor-error-boundary";
import { EditorViewRouteHandler } from "./features/editor/editor-view";
import ExternalFileView from "./features/external-file/external-file-view";
import HomePage from "./features/home/home-page";
import type { AppStore } from "./features/store/redux";
import { noteLoader } from "./lib/note-loader";

function App({ store }: { store: AppStore }) {
  return (
    <div className="w-full h-full overflow-hidden app-fade-in">
      <Provider store={store}>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />}></Route>
              <Route
                path="/page/:pageId"
                loader={({ params }) => noteLoader({ params, store })}
                element={
                  <EditorErrorBoundary>
                    <EditorViewRouteHandler />
                  </EditorErrorBoundary>
                }
              ></Route>
              <Route path="settings" element={<></>}></Route>
              {/* custom: a .md file opened from Windows, read only */}
              <Route
                path="file"
                element={
                  <EditorErrorBoundary>
                    <ExternalFileView />
                  </EditorErrorBoundary>
                }
              ></Route>
            </Route>
          </Routes>
        </HashRouter>
      </Provider>
    </div>
  );
}

export default App;
