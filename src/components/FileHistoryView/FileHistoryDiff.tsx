import { Suspense } from "react";
import { useTranslation } from "react-i18next";

import { useFileHistory } from "../../state/fileHistory";
import type { HistoryData } from "../../state/history";
import {
  useActiveRepository,
  useNavigation,
  useNavigationActions,
} from "../../state/workspace";
import { useWorktreeSnapshot } from "../../state/worktree";
import { FileViewerHeader } from "../FileDiffView/FileViewerHeader";
import { LazyFileDiffView } from "../FileDiffView/lazy";

import "./FileHistoryView.css";

/**
 * The centre of a file's history: the file's change in the commit that is
 * picked, against its first parent. With nothing picked it shows the newest
 * commit, so the view is never empty while the history has rows.
 */
export function FileHistoryDiff({
  history,
}: {
  readonly history: HistoryData;
}) {
  const { t } = useTranslation(["fileHistory", "common"]);
  const root = useActiveRepository()?.path ?? null;
  const view = useNavigation((navigation) => navigation.fileHistory);
  const selection = useNavigation((navigation) => navigation.selection);
  const actions = useNavigationActions();
  const file = useFileHistory(root, view);
  const localFiles = useWorktreeSnapshot(root).data;

  if (root === null || view === null) return null;
  const returnsToFile =
    selection.kind !== "history" && selection.filePath !== null;
  const back = (
    <button
      type="button"
      className="button"
      title={t("backHint")}
      onClick={actions.closeFileHistory}
    >
      {t(returnsToFile ? "backToFile" : "back")}
    </button>
  );
  const localSide = localFiles?.unstaged.files.some(
    (entry) => entry.path === view.path,
  )
    ? "unstaged"
    : localFiles?.staged.files.some((entry) => entry.path === view.path)
      ? "staged"
      : null;
  const returnsToLocal =
    selection.kind === "worktree" &&
    selection.filePath === view.path &&
    selection.side === localSide;
  const localAction = localSide !== null && !returnsToLocal && (
    <button
      type="button"
      className="button"
      onClick={() => {
        actions.closeFileHistory();
        actions.selectFile(view.path, localSide);
      }}
    >
      {t("localChanges")}
    </button>
  );

  const shownId = view.selectedCommitId ?? file.rows[0]?.commit.id ?? null;
  const shown = file.rows.find((row) => row.commit.id === shownId) ?? null;
  const placeholder = (
    <section className="file-diff" aria-label={t("title", { path: view.path })}>
      <FileViewerHeader
        path={view.path}
        summary={t("open")}
        back={back}
        views={null}
        actions={localAction}
      />
      <div className="file-diff__body">
        <p className="state" role="status">
          {t(file.isLoading || shown !== null ? "loading" : "empty")}
        </p>
      </div>
    </section>
  );
  if (shown === null) return placeholder;

  const inGraph = history.commitIndexById.has(shown.commit.id);
  return (
    <div className="file-history-diff">
      {!inGraph && (
        <p className="file-history__notice" role="note">
          {t("outsideScope")}
        </p>
      )}
      <Suspense fallback={placeholder}>
        <LazyFileDiffView
          repositoryPath={root}
          commit={shown.commit}
          path={shown.path_at_commit}
          historyControls={{
            path: view.path,
            back,
            actions: (
              <>
                {inGraph && (
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      actions.closeFileHistory();
                      actions.revealCommit(shown.commit.id);
                    }}
                  >
                    {t("showInGraph")}
                  </button>
                )}
                {localAction}
              </>
            ),
          }}
        />
      </Suspense>
    </div>
  );
}
