import { StashDetailPanel } from "../StashView/StashDetailPanel";
import { useStashRuntime } from "../../state/stashes";
import { focusStashControl } from "../StashView/metadata";
import { useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";

import { getStartupRepository } from "../../lib/ipc";

import { BrandLogo } from "../BrandLogo/BrandLogo";
import { CommitDetailPanel } from "../CommitDetailPanel";
import { CommitSearch } from "../CommitSearch";
import { ErrorMessage } from "../ErrorMessage";
import { FileHistoryDiff, FileHistorySidebar } from "../FileHistoryView";
import { LazyFileDiffView } from "../FileDiffView/lazy";
import { ProjectLibrary } from "../ProjectLibrary/ProjectLibrary";
import { openProjectAt } from "../../state/openProject";
import { PreferencesMenu } from "../PreferencesMenu";
import { Resizer } from "../Resizer";
import { Actions } from "../Toolbar";
import { RemoteControls } from "../Toolbar/Toolbar";
import { INSPECTOR, SIDEBAR, useLayout } from "../../state/layout";
import { useLiveRepository } from "../../state/liveRepository";
import { Sidebar } from "../Sidebar";
import { TabBar, useTabShortcuts } from "../TabBar";
import { WorkingTreeDetailPanel } from "../WorkingTreeDetailPanel";
import { ReleaseDetailView } from "../TagsReleasesPanel/ReleaseDetailView";
import { useCommitMetadata } from "../../state/commitMetadata";
import { useHistory } from "../../state/history";
import { useCurrentBranch } from "../../state/refs";
import { useRepositoryWorktrees } from "../../state/repositoryWorktrees";
import {
  selectedCommitId as getSelectedCommitId,
  selectedFilePath as getSelectedFilePath,
} from "../../state/navigation";
import {
  useActiveRepository,
  useNavigation,
  useNavigationActions,
  useWorkspace,
  tabOf,
} from "../../state/workspace";
import { useGitActions } from "../../state/gitActions";
import { useRemoteSetup } from "../../state/repoSetup";
import { useProjectCache } from "../../state/projectCache";
import { useNativeMenu } from "../../state/nativeMenu";
import { useOpenRepositoriesSync } from "../../state/openRepositories";
import { useVerifyActiveProject } from "../../state/verifyProject";
import { invalidateLive, queryKeys } from "../../state/queryKeys";

import { UnreachableProject } from "./UnreachableProject";
import { HistoryView } from "./HistoryView";
import { RepositoryPicker } from "./RepositoryPicker";
import { useDroppedFolders } from "./useDroppedFolders";
import { useOpenFolder } from "./useOpenFolder";

import "./AppShell.css";

const StashFileView = lazy(async () => {
  const module = await import("../StashView/StashFileView");
  return { default: module.StashFileView };
});

const NO_EXCLUSIONS: readonly string[] = [];
const GitHubPicker = lazy(async () => {
  const module = await import("../GitHubPicker/GitHubPicker");
  return { default: module.GitHubPicker };
});
const NewRepositoryDialog = lazy(async () => {
  const module = await import("../NewRepository");
  return { default: module.NewRepositoryDialog };
});

/** The application window: toolbar, navigation and history. */
export function AppShell() {
  const { t } = useTranslation([
    "shell",
    "common",
    "stash",
    "releases",
    "repoSetup",
  ]);
  const [newRepoOpen, setNewRepoOpen] = useState(false);
  const repository = useActiveRepository();
  const verified = useWorkspace(
    (state) =>
      state.activeRoot !== null &&
      tabOf(state, state.activeRoot)?.verification.status === "verified",
  );
  const homeOpen = useWorkspace((state) => state.homeOpen);
  // The home screen takes the window without closing the project behind it,
  // so what belongs to a project shows only while that project does.
  const project = homeOpen ? null : repository;
  const readableRoot = verified ? (repository?.path ?? null) : null;
  const activeWorktrees = useRepositoryWorktrees(readableRoot);
  const repositoryRoots = useMemo(
    () =>
      new Set(activeWorktrees.data?.worktrees.map((tree) => tree.root) ?? []),
    [activeWorktrees.data],
  );
  const selection = useNavigation((navigation) => navigation.selection);
  const selectedCommitId = useNavigation(getSelectedCommitId);
  const history = useHistory(readableRoot);
  const selectedFilePath = useNavigation(getSelectedFilePath);
  const stash = useNavigation((nav) => nav.stash);
  const releaseView = useNavigation((nav) => nav.releaseView);
  const fileHistory = useNavigation((navigation) => navigation.fileHistory);
  const showGitHub = useWorkspace((state) => state.githubOpen);
  const setShowGitHub = useWorkspace((state) => state.setGitHubOpen);
  const layout = useLayout();
  const queryClient = useQueryClient();
  const excludedReferences = useWorkspace(
    (state) =>
      state.referenceFilters.find((entry) => entry.path === repository?.path)
        ?.excluded ?? NO_EXCLUSIONS,
  );

  const watcher = useLiveRepository(readableRoot);
  useStashRuntime(readableRoot, watcher.status.kind === "degraded");
  const currentBranch = useCurrentBranch(readableRoot);
  const gitActions = useGitActions(repository?.path ?? null);
  const remoteSetup = useRemoteSetup(readableRoot);
  const sidebarPinned = useNavigation((navigation) => navigation.sidebarPinned);
  const sidebarTemporaryOpen = useNavigation(
    (navigation) => navigation.sidebarTemporaryOpen,
  );
  const searchQuery = useNavigation((navigation) => navigation.searchQuery);

  const {
    revealCommit,
    closeStash,
    updateStash,
    setSidebarPinned,
    setSidebarTemporaryOpen,
    setSearchQuery,
  } = useNavigationActions();
  const changeReferenceFilters = useWorkspace(
    (state) => state.changeReferenceFilters,
  );
  const openProject = useWorkspace((state) => state.openProject);
  const notice = useWorkspace((state) => state.notice);
  const dismissNotice = useWorkspace((state) => state.dismissNotice);
  // Compared by value: a tab's own navigation changing is not a change of
  // which projects are open.
  const openPaths = useWorkspace(
    useShallow((state) => state.tabs.map((tab) => tab.repository.path)),
  );
  const openSync = useOpenRepositoriesSync(openPaths);
  const verification = useVerifyActiveProject();
  useProjectCache();
  const folder = useOpenFolder();
  const dragging = useDroppedFolders(folder.openDropped);
  useTabShortcuts(folder.choose);
  const nativeMenu = useNativeMenu(folder.choose);

  useEffect(() => {
    // The window says which repository it is showing, so two of them are
    // tellable apart in the dock and in the window switcher.
    document.title =
      project === null ? "GitCanvas" : t("title", { name: project.name });
  }, [project, t]);

  useEffect(() => {
    // `gitcanvas /path/to/repo` opens straight into that repository. Failure is
    // deliberately quiet: the window still opens and the picker is right there,
    // which beats a startup error over an argument the user may have mistyped.
    let cancelled = false;
    let projectsChanged = false;
    const unsubscribe = useWorkspace.subscribe((state, previous) => {
      const now = state.tabs.map((tab) => tab.repository.path);
      const before = previous.tabs.map((tab) => tab.repository.path);
      if (
        state.activeRoot !== previous.activeRoot ||
        state.githubOpen !== previous.githubOpen ||
        state.homeOpen !== previous.homeOpen ||
        now.length !== before.length ||
        now.some((root, i) => root !== before[i])
      ) {
        projectsChanged = true;
      }
    });
    void getStartupRepository()
      .then((startup) => {
        if (!cancelled && !projectsChanged && startup !== null) {
          openProject(startup);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [openProject]);
  const selectedIndex =
    selectedCommitId === null
      ? undefined
      : history.commitIndexById.get(selectedCommitId);
  const loadedSelection =
    selectedIndex === undefined
      ? null
      : (history.commits[selectedIndex] ?? null);
  const metadata = useCommitMetadata(
    readableRoot,
    selectedCommitId,
    loadedSelection,
  );
  const selected = metadata.data ?? null;
  const selectedOutOfScope =
    selectedCommitId !== null &&
    loadedSelection === null &&
    !history.isLoading &&
    !history.hasNextPage &&
    history.error === null;
  const readingCommitFile = selected !== null && selectedFilePath !== null;
  const worktreeFile = selection.kind === "worktree" ? selection : null;
  const readingWorktreeFile =
    worktreeFile !== null && worktreeFile.filePath !== null;
  const readingFile =
    stash === null
      ? readingCommitFile || readingWorktreeFile
      : stash.center === "file";
  useEffect(() => {
    if (stash === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector("[role=menu]") !== null
      )
        return;
      event.preventDefault();
      if (stash.center !== "graph") {
        updateStash(stash.entry.stash_id, (view) => ({
          ...view,
          center: "graph",
        }));
        focusStashControl("[data-stash-close]");
      } else {
        closeStash();
        focusStashControl(`[data-stash-row="${stash.entry.stash_id}"]`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [stash, closeStash, updateStash]);
  // A file's history keeps the commit list where the branches are; reading a
  // file would otherwise fold that list away.
  const collapseSidebar =
    readingFile &&
    !sidebarPinned &&
    !sidebarTemporaryOpen &&
    fileHistory === null;

  return (
    <div className="app-shell">
      {dragging && (
        <div className="app-shell__drop" role="status">
          {t("drop.hint")}
        </div>
      )}
      <div className="app-shell__chrome">
        <TabBar
          folder={folder}
          onNewRepository={() => {
            setNewRepoOpen(true);
          }}
          repositoryRoots={repositoryRoots}
          repositoryId={activeWorktrees.data?.repository_id ?? null}
        />
        <header className="toolbar">
          <BrandLogo className="toolbar__brand" variant="mark" decorative />
          {project !== null && (
            <span className="toolbar__repository" title={project.name}>
              {project.name}
            </span>
          )}
          {project !== null && (
            <button
              type="button"
              className="button"
              title={t("toolbar.refreshHint")}
              onClick={() => {
                void invalidateLive(queryClient, project.path);
              }}
            >
              {t("toolbar.refresh")}
            </button>
          )}
          {watcher.status.kind === "degraded" && (
            <div role="alert" className="toolbar__status">
              <ErrorMessage error={watcher.status.error} />
              <button type="button" className="button" onClick={watcher.retry}>
                {t("common:actions.retry")}
              </button>
            </div>
          )}
          {notice !== null && (
            <div role="status" className="toolbar__status">
              <span>
                {notice.code === "pathCopyFailed"
                  ? t("workspace.pathCopyFailed", { path: notice.path })
                  : t(`workspace.${notice.code}`, { max: notice.max })}
              </span>
              <button type="button" className="button" onClick={dismissNotice}>
                {t("workspace.dismiss")}
              </button>
            </div>
          )}
          {nativeMenu.error !== null && (
            <div role="alert" className="toolbar__status">
              <ErrorMessage
                error={nativeMenu.error}
                lead={t("toolbar.menuFailed")}
              />
              <button
                type="button"
                className="button"
                onClick={nativeMenu.retry}
              >
                {t("common:actions.retry")}
              </button>
            </div>
          )}
          {openSync.error !== null && (
            <div role="alert" className="toolbar__status">
              <ErrorMessage
                error={openSync.error}
                lead={t("toolbar.openSyncFailed")}
              />
              <button type="button" className="button" onClick={openSync.retry}>
                {t("common:actions.retry")}
              </button>
            </div>
          )}
          {project !== null &&
            readingFile &&
            fileHistory === null &&
            excludedReferences.length > 0 && (
              <button
                type="button"
                className="button"
                aria-expanded={sidebarTemporaryOpen || sidebarPinned}
                title={t("toolbar.filterIndicator", {
                  count: excludedReferences.length,
                })}
                onClick={() => {
                  setSidebarTemporaryOpen(!sidebarTemporaryOpen);
                }}
              >
                {t("toolbar.filterIndicator", {
                  count: excludedReferences.length,
                })}
              </button>
            )}
          {project !== null && readingFile && fileHistory === null && (
            <button
              type="button"
              className="button"
              aria-pressed={sidebarPinned}
              title={t("toolbar.branchesHint")}
              onClick={() => {
                setSidebarPinned(!sidebarPinned);
              }}
            >
              {t("toolbar.branches")}
            </button>
          )}
          {project !== null && !readingFile && releaseView === null && (
            <CommitSearch
              key={project.path}
              commits={history.commits}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              onGo={revealCommit}
            />
          )}
          <div className="toolbar__spacer" />
          <PreferencesMenu />
          {project !== null && (
            <>
              <Actions
                actions={gitActions}
                currentBranch={currentBranch}
                pushPlan={
                  remoteSetup.data?.offer.kind === "Ready"
                    ? remoteSetup.data.offer.plan
                    : null
                }
              />
              <RemoteControls
                path={project.path}
                originUrl={
                  remoteSetup.data?.origin.kind === "Present"
                    ? remoteSetup.data.origin.url
                    : null
                }
                canConnect={remoteSetup.data?.origin.kind === "Absent"}
                onChanged={() => {
                  for (const queryKey of [
                    queryKeys.remoteSetup(project.path),
                    queryKeys.refs(project.path),
                    queryKeys.history(project.path),
                    ["commit", project.path],
                    ["release-source", project.path],
                    ["releases", project.path],
                    ["cached-releases", project.path],
                  ])
                    void queryClient.invalidateQueries({ queryKey });
                }}
              />
            </>
          )}
        </header>
      </div>

      {showGitHub ? (
        <Suspense
          fallback={
            <p className="state" role="status">
              {t("startup.loading")}
            </p>
          }
        >
          <GitHubPicker
            onClose={() => {
              setShowGitHub(false);
            }}
          />
        </Suspense>
      ) : project === null ? (
        <div className="app-shell__empty">
          <BrandLogo className="app-shell__empty-logo" variant="stacked" />
          <p className="app-shell__empty-hint">{t("empty.hint")}</p>
          <div className="app-shell__empty-actions">
            <RepositoryPicker folder={folder} showError={false} />
            <button
              type="button"
              className="button"
              onClick={() => {
                setNewRepoOpen(true);
              }}
            >
              {t("repoSetup:library.newRepository")}
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setShowGitHub(true);
              }}
            >
              {t("empty.clone")}
            </button>
          </div>
          {folder.error !== null && (
            <div
              className="state state--error app-shell__empty-error"
              role="alert"
            >
              <ErrorMessage error={folder.error.cause} />
            </div>
          )}
          <ProjectLibrary />
        </div>
      ) : verification.error !== null ? (
        <UnreachableProject
          root={project.path}
          error={verification.error}
          retry={verification.retry}
        />
      ) : !verified ? (
        <p className="state" role="status">
          {t("workspace.verifying")}
        </p>
      ) : (
        <div
          // Replaced, not updated, when another project is shown, so nothing a
          // view keeps for itself (scroll offset, focus, a half-typed field)
          // carries over from the project that was on screen before.
          key={project.path}
          className="app-shell__body"
          style={
            {
              /*
               * Reading a file gets the sidebar's width back: branches are
               * navigation between commits, and a file is not one of them.
               * Pinning overrides that for anyone who wants it anyway.
               *
               * Collapsing is width only. The children are always the same
               * five, because the grid declares five columns and dropping a
               * child shifts every later one into the wrong column — which
               * once put the file view in the sidebar's zero-width slot and
               * left the inspector filling the window.
               */
              "--sidebar-width": collapseSidebar
                ? "0px"
                : `${String(layout.sidebar)}px`,
              "--sidebar-divider": collapseSidebar ? "0px" : "auto",
              "--inspector-width":
                releaseView === null ? `${String(layout.inspector)}px` : "0px",
            } as React.CSSProperties
          }
        >
          {fileHistory !== null ? (
            <FileHistorySidebar />
          ) : (
            <Sidebar
              hidden={collapseSidebar}
              onCheckout={gitActions.checkout}
            />
          )}
          <Resizer
            label={t("resizer.sidebar")}
            width={layout.sidebar}
            initialWidth={SIDEBAR.initial}
            min={SIDEBAR.min}
            max={layout.sidebarMax}
            grows="right"
            onResize={layout.setSidebar}
            hidden={collapseSidebar}
          />
          <main
            className="app-shell__history"
            aria-label={
              releaseView === null ? t("history.label") : t("releases:title")
            }
          >
            <Suspense
              fallback={
                <p className="state" role="status">
                  {t("startup.loading")}
                </p>
              }
            >
              {releaseView !== null ? (
                <ReleaseDetailView
                  repositoryPath={project.path}
                  releaseId={releaseView.releaseId}
                />
              ) : stash !== null ? (
                stash.center === "file" ? (
                  <StashFileView root={project.path} view={stash} />
                ) : stash.center === "choose_file" ? (
                  <p className="state" role="status">
                    {t("stash:choose")}
                  </p>
                ) : (
                  <HistoryView history={history} />
                )
              ) : fileHistory !== null ? (
                <FileHistoryDiff history={history} />
              ) : selected !== null && selectedFilePath !== null ? (
                <LazyFileDiffView
                  repositoryPath={project.path}
                  commit={selected}
                  path={selectedFilePath}
                  snapshot={
                    selection.kind === "commit" &&
                    selection.fileMode === "snapshot"
                  }
                />
              ) : worktreeFile !== null && worktreeFile.filePath !== null ? (
                <LazyFileDiffView
                  repositoryPath={project.path}
                  path={worktreeFile.filePath}
                  worktree={{ side: worktreeFile.side }}
                />
              ) : (
                <HistoryView history={history} />
              )}
            </Suspense>
          </main>
          <Resizer
            label={t("resizer.inspector")}
            width={layout.inspector}
            initialWidth={INSPECTOR.initial}
            min={INSPECTOR.min}
            max={layout.inspectorMax}
            grows="left"
            onResize={layout.setInspector}
            hidden={releaseView !== null}
          />
          {releaseView !== null ? (
            <aside className="detail-panel" hidden aria-hidden="true" />
          ) : stash !== null ? (
            <StashDetailPanel root={project.path} view={stash} />
          ) : selected === null && selectedCommitId !== null ? (
            <aside
              className="detail-panel"
              aria-label={t("workspace.commitDetails")}
            >
              {metadata.isError ? (
                <div role="alert">
                  <ErrorMessage
                    error={metadata.error}
                    lead={t("workspace.commitFailed")}
                  />
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      void metadata.refetch();
                    }}
                  >
                    {t("common:actions.retry")}
                  </button>
                </div>
              ) : (
                <p role="status" className="state">
                  {t("workspace.commitLoading")}
                </p>
              )}
            </aside>
          ) : selected === null ? (
            <WorkingTreeDetailPanel repositoryPath={project.path} />
          ) : (
            <CommitDetailPanel
              repositoryPath={project.path}
              commit={selected}
              outsideHistoryScope={selectedOutOfScope}
              onShowAllAndLocate={() => {
                changeReferenceFilters(project.path, []);
                revealCommit(selectedCommitId ?? selected.id);
              }}
            />
          )}
        </div>
      )}
      {newRepoOpen && (
        <Suspense fallback={null}>
          <NewRepositoryDialog
            onClose={() => {
              setNewRepoOpen(false);
            }}
            onCompleted={(path) => {
              setNewRepoOpen(false);
              for (const queryKey of [
                queryKeys.remoteSetup(path),
                queryKeys.refs(path),
                queryKeys.history(path),
                ["release-source", path],
                ["releases", path],
                ["cached-releases", path],
              ])
                void queryClient.invalidateQueries({ queryKey });
              void openProjectAt(path);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
