import { WholeFilePreview } from "./WholeFilePreview";
import { FileViewerHeader, FileViewerWrap } from "./FileViewerHeader";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type {
  CommitInfo,
  FileContent,
  WorktreeFileContent,
  ImageVersion,
} from "../../bindings";
import { errorKind } from "../../lib/errors";
import { getFileContent, getWorktreeFileContent } from "../../lib/ipc";
import { useCommitDiff } from "../../state/diff";
import { fileHistoryUnavailable } from "../../state/fileHistory";
import { useRepositoryRefs } from "../../state/refs";
import { useNavigation, useNavigationActions } from "../../state/workspace";
import { useWorktreeFileDiff, useWorktreeSnapshot } from "../../state/worktree";
import {
  shouldProbeImage,
  useCommitImage,
  useWorktreeImage,
} from "../../state/image";
import { queryKeys } from "../../state/queryKeys";
import { shortId } from "../CommitTable/format";
import { DiffViewer } from "../DiffViewer";
import { DiffStat } from "../DiffStat/DiffStat";
import { ErrorMessage } from "../ErrorMessage";
import { ImageCompare } from "../ImageCompare";
import { isMarkdownPath } from "../Markdown/isMarkdownPath";

interface SharedProps {
  readonly repositoryPath: string;
  readonly path: string;
  /** History owns the return action and keeps the choice while changing revisions. */
  readonly historyControls?: {
    readonly path: string;
    readonly back: ReactNode;
    readonly actions: ReactNode;
  };
}

/** Source-specific inputs for a commit or local worktree file view. */
export type FileDiffViewProps =
  | (SharedProps & {
      readonly commit: CommitInfo;
      readonly worktree?: never;
      readonly snapshot?: boolean;
    })
  | (SharedProps & {
      readonly commit?: never;
      readonly worktree: { readonly side: "staged" | "unstaged" };
      readonly snapshot?: never;
    });

type Mode = "diff" | "file" | "image" | "preview";

/** One commit or one local file, with an impossible-to-confuse source. */
export function FileDiffView(props: FileDiffViewProps) {
  const { t } = useTranslation(["files", "common", "fileHistory"]);
  const { repositoryPath, path, historyControls } = props;
  const embedded = historyControls !== undefined;

  const { selectFile, expandFile, openFileHistory } = useNavigationActions();
  const expandPath = useNavigation((navigation) => navigation.expandedFilePath);
  const [wrap, setWrap] = useState(true);
  const [choice, setChoice] = useState<{
    key: string;
    mode: Mode;
  }>({ key: "", mode: "diff" });

  const isWorktree = props.worktree !== undefined;
  const isSnapshot = !isWorktree && props.snapshot === true;
  // A file's history starts where this diff reads: its commit, or HEAD for local changes.
  const head = useRepositoryRefs(isWorktree ? repositoryPath : null).data?.head;
  const historyStart = isWorktree ? (head ?? null) : props.commit.id;
  const historyUnavailable = fileHistoryUnavailable(path, historyStart);
  const sourceKey = isWorktree
    ? props.worktree.side
    : `commit-${props.commit.id}`;
  const key =
    historyControls !== undefined
      ? `history/${historyControls.path}`
      : `${sourceKey}/${path}`;
  const selectedMode = choice.key === key ? choice.mode : null;
  const expanded = expandPath === path;

  const commitDiff = useCommitDiff(
    repositoryPath,
    isWorktree ? null : props.commit.id,
    expandPath === path ? expandPath : null,
    isWorktree || isSnapshot ? null : path,
  );
  const localSnapshot = useWorktreeSnapshot(isWorktree ? repositoryPath : null);
  const localRevision = localSnapshot.data?.revision;
  const worktreeFileDiff = useWorktreeFileDiff(
    repositoryPath,
    isWorktree && localRevision !== undefined
      ? {
          side: props.worktree.side,
          path,
          expected_revision: localRevision,
          expand: expanded,
        }
      : null,
  );
  const diff = isWorktree ? worktreeFileDiff : commitDiff;
  const file = isWorktree
    ? worktreeFileDiff.data?.file
    : commitDiff.data?.files.find((entry) => entry.path === path);
  const deleted = file?.change === "Deleted";
  const probeImage = shouldProbeImage({ path, omitted: file?.omitted ?? null });
  const previousPath = file?.old_path ?? null;
  const commitPreviousImageRequest =
    !isWorktree && !isSnapshot && probeImage
      ? {
          commit_id: props.commit.id,
          path,
          previous_path: previousPath,
          version: "previous" as const,
        }
      : null;
  const commitSavedImageRequest =
    !isWorktree && probeImage
      ? {
          commit_id: props.commit.id,
          path,
          previous_path: previousPath,
          version: "saved" as const,
        }
      : null;
  const worktreePreviousImageRequest =
    isWorktree && probeImage && localRevision !== undefined
      ? {
          side: props.worktree.side,
          path,
          previous_path: previousPath,
          version: "previous" as const,
          expected_revision: localRevision,
        }
      : null;
  const worktreeSavedImageRequest =
    isWorktree && probeImage && localRevision !== undefined
      ? {
          side: props.worktree.side,
          path,
          previous_path: previousPath,
          version: "saved" as const,
          expected_revision: localRevision,
        }
      : null;
  const [imageExpansion, setImageExpansion] = useState<{
    key: string;
    previous: boolean;
    saved: boolean;
  }>({ key: "", previous: false, saved: false });
  const previousExpanded =
    imageExpansion.key === key && imageExpansion.previous;
  const savedExpanded = imageExpansion.key === key && imageExpansion.saved;
  const expandImage = (version: ImageVersion) => {
    setImageExpansion((current) => ({
      key,
      previous:
        (current.key === key && current.previous) || version === "previous",
      saved: (current.key === key && current.saved) || version === "saved",
    }));
  };
  const commitPreviousImage = useCommitImage(
    repositoryPath,
    commitPreviousImageRequest,
    previousExpanded,
  );
  const commitSavedImage = useCommitImage(
    repositoryPath,
    commitSavedImageRequest,
    savedExpanded,
  );
  const worktreePreviousImage = useWorktreeImage(
    repositoryPath,
    worktreePreviousImageRequest,
    previousExpanded,
  );
  const worktreeSavedImage = useWorktreeImage(
    repositoryPath,
    worktreeSavedImageRequest,
    savedExpanded,
  );
  const previousImage = isWorktree
    ? (worktreePreviousImage.data?.outcome ?? null)
    : isSnapshot
      ? { kind: "missing" as const }
      : (commitPreviousImage.data ?? null);
  const savedImage = isWorktree
    ? (worktreeSavedImage.data?.outcome ?? null)
    : (commitSavedImage.data ?? null);
  const imageAvailable =
    previousImage?.kind === "image" || savedImage?.kind === "image";
  const imageProbePending =
    (commitPreviousImageRequest !== null && commitPreviousImage.isPending) ||
    (commitSavedImageRequest !== null && commitSavedImage.isPending) ||
    (worktreePreviousImageRequest !== null &&
      worktreePreviousImage.isPending) ||
    (worktreeSavedImageRequest !== null && worktreeSavedImage.isPending);
  const markdown = isMarkdownPath(path);
  const compatibleMode =
    (selectedMode === "preview" && !markdown) ||
    (selectedMode === "image" && !imageAvailable && !imageProbePending)
      ? null
      : selectedMode;
  const mode: Mode =
    compatibleMode ??
    (markdown && (isSnapshot || file !== undefined)
      ? "preview"
      : isSnapshot
        ? probeImage
          ? "image"
          : "file"
        : file?.omitted === "Binary" && (imageAvailable || imageProbePending)
          ? "image"
          : "diff");
  // A commit that deleted a file has no content of its own. Its previous version
  // is the file at the first parent, which the whole-file view shows instead.
  const previousCommitId = deleted ? (props.commit?.parents[0] ?? null) : null;
  const canReadWhole = isWorktree || !deleted || previousCommitId !== null;
  const contentCommitId = deleted
    ? previousCommitId
    : (props.commit?.id ?? null);
  const contentPath = deleted ? (previousPath ?? path) : path;

  useEffect(() => {
    if (
      isSnapshot &&
      commitDiff.data?.files.some((entry) => entry.path === path) === true
    ) {
      // The file tree can be opened while the changed-file diff is still
      // loading. Once it arrives, changed files always use their patch view.
      selectFile(path, "commit", "diff");
    }
  }, [commitDiff.data, isSnapshot, path, selectFile]);

  const whole = useQuery<FileContent | WorktreeFileContent>({
    queryKey: [
      ...queryKeys.file(
        repositoryPath,
        isWorktree
          ? { kind: "worktree", side: props.worktree.side }
          : { kind: "commit", commitId: contentCommitId ?? "none" },
        contentPath,
        expanded,
        localRevision,
      ),
      isWorktree && deleted ? "previous" : null,
    ],
    enabled:
      (mode === "file" || mode === "preview") &&
      canReadWhole &&
      (!embedded || !diff.isPending) &&
      (!isWorktree || localRevision !== undefined),
    queryFn: () => {
      if (isWorktree) {
        return getWorktreeFileContent(repositoryPath, {
          side: props.worktree.side,
          path: contentPath,
          ...(deleted
            ? { version: "previous" as const, previous_path: previousPath }
            : {}),
          expected_revision: localRevision ?? null,
          expand: expanded,
        });
      }
      return getFileContent(repositoryPath, {
        commit_id: contentCommitId ?? props.commit.id,
        path: contentPath,
        expand: expanded,
      });
    },
    staleTime: isWorktree ? 1_000 : Infinity,
  });

  const refetchLocalSnapshot = localSnapshot.refetch;
  const worktreeRevisionStale =
    isWorktree &&
    localRevision !== undefined &&
    [
      diff.error,
      whole.error,
      worktreePreviousImage.error,
      worktreeSavedImage.error,
    ].some((failure) => errorKind(failure) === "WorktreeChanged");
  useEffect(() => {
    if (!isWorktree) return;
    const failure =
      diff.error ??
      whole.error ??
      worktreePreviousImage.error ??
      worktreeSavedImage.error;
    if (failure === null) return;

    // A read is tied to the revision it was asked for, so editing the file
    // while it is open makes that read fail as stale. The file is still there:
    // take the new revision and read again instead of closing what the user is
    // looking at. Other failures stay visible in the selected file view.
    if (errorKind(failure) === "WorktreeChanged") {
      void refetchLocalSnapshot();
      return;
    }
  }, [
    diff.error,
    whole.error,
    worktreePreviousImage.error,
    worktreeSavedImage.error,
    isWorktree,
    refetchLocalSnapshot,
    localRevision,
  ]);

  useEffect(() => {
    if (embedded) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") selectFile(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [embedded, selectFile]);

  const setMode = (next: Mode) => {
    setChoice({ key, mode: next });
  };
  const showWrap = mode === "diff" || mode === "file";
  const historyAction =
    historyControls?.actions ??
    (!isSnapshot && !embedded && (
      <button
        type="button"
        className="button"
        disabled={historyUnavailable !== null}
        title={
          historyUnavailable === null
            ? t("fileHistory:open")
            : t(`fileHistory:unavailable.${historyUnavailable}`)
        }
        onClick={() => {
          if (historyStart !== null)
            openFileHistory(path, historyStart, isWorktree);
        }}
      >
        {t("fileHistory:open")}
      </button>
    ));
  const changes = mode === "diff" && file !== undefined ? file : null;
  const lines = mode === "file" ? whole.data?.lines : undefined;

  return (
    <section
      className="file-diff"
      aria-label={t(isSnapshot ? "diff.fileAt" : "diff.changes", { path })}
    >
      <FileViewerHeader
        path={path}
        summary={
          isWorktree
            ? t(
                props.worktree.side === "staged"
                  ? "diff.localStaged"
                  : "diff.localUnstaged",
              )
            : t("diff.inCommit", {
                id: shortId(props.commit.id),
                summary: props.commit.summary,
              })
        }
        back={
          historyControls?.back ?? (
            <button
              type="button"
              className="button"
              title={t("diff.backHint")}
              onClick={() => {
                selectFile(null);
              }}
            >
              {t("diff.back")}
            </button>
          )
        }
        status={
          changes !== null ? (
            <DiffStat
              insertions={changes.insertions}
              deletions={changes.deletions}
            />
          ) : lines !== undefined ? (
            t("diff.lines", { count: lines })
          ) : null
        }
        views={
          ((!isSnapshot && canReadWhole) ||
            (isSnapshot && (markdown || probeImage))) && (
            <div
              className="segmented"
              role="group"
              aria-label={t("diff.modeLabel")}
            >
              {!isSnapshot && (
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={mode === "diff"}
                  onClick={() => {
                    setMode("diff");
                  }}
                >
                  {t("diff.modeChanges")}
                </button>
              )}
              {markdown && (
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={mode === "preview"}
                  disabled={!isSnapshot && file === undefined}
                  onClick={() => {
                    setMode("preview");
                  }}
                >
                  {t("diff.modePreview")}
                </button>
              )}
              <button
                type="button"
                className="segmented__option"
                aria-pressed={mode === "file"}
                onClick={() => {
                  setMode("file");
                }}
              >
                {deleted ? t("diff.modeBeforeDeletion") : t("diff.modeWhole")}
              </button>
              {(imageAvailable || (isSnapshot && probeImage)) && (
                <button
                  type="button"
                  className="segmented__option"
                  aria-pressed={mode === "image"}
                  onClick={() => {
                    setMode("image");
                  }}
                >
                  {t("diff.modeImage")}
                </button>
              )}
            </div>
          )
        }
        actions={
          (showWrap || historyAction) && (
            <>
              {showWrap && (
                <FileViewerWrap
                  pressed={wrap}
                  onToggle={() => {
                    setWrap((on) => !on);
                  }}
                />
              )}
              {historyAction}
            </>
          )
        }
      />

      <div className="file-diff__body">
        {isWorktree && localSnapshot.error !== null && (
          <div className="state file-diff__state" role="alert">
            <ErrorMessage error={localSnapshot.error} />
          </div>
        )}
        {worktreeRevisionStale ? (
          <p className="state file-diff__state" role="status">
            {t("diff.readingFile")}
          </p>
        ) : mode === "diff" ? (
          <>
            {diff.isPending && (
              <p className="state file-diff__state">{t("diff.readingDiff")}</p>
            )}
            {diff.error !== null && (
              <div className="state file-diff__state" role="alert">
                <ErrorMessage error={diff.error} />
              </div>
            )}
            {diff.data !== undefined && file === undefined && (
              <p className="state file-diff__state" role="alert">
                {isWorktree
                  ? t("diff.notInLocal")
                  : t("diff.notInCommit", { path })}
              </p>
            )}
            {file !== undefined && (
              <DiffViewer
                file={file}
                wrap={wrap}
                expanding={diff.isFetching}
                onExpand={() => {
                  expandFile(path);
                }}
              />
            )}
          </>
        ) : mode === "image" ? (
          <ImageCompare
            path={path}
            previous={previousImage ?? { kind: "missing" }}
            saved={savedImage ?? { kind: "missing" }}
            previousLoading={
              (commitPreviousImageRequest !== null &&
                commitPreviousImage.isPending) ||
              (worktreePreviousImageRequest !== null &&
                worktreePreviousImage.isPending)
            }
            savedLoading={
              (commitSavedImageRequest !== null &&
                commitSavedImage.isPending) ||
              (worktreeSavedImageRequest !== null &&
                worktreeSavedImage.isPending)
            }
            previousError={
              commitPreviousImage.error ?? worktreePreviousImage.error ?? null
            }
            savedError={
              commitSavedImage.error ?? worktreeSavedImage.error ?? null
            }
            previousExpanded={previousExpanded}
            savedExpanded={savedExpanded}
            onExpand={expandImage}
          />
        ) : (
          <>
            {deleted && previousCommitId !== null && (
              <p className="diff-viewer__notice">
                {t("diff.beforeDeletion", { id: shortId(previousCommitId) })}
              </p>
            )}
            {whole.isPending && (
              <p className="state file-diff__state">{t("diff.readingFile")}</p>
            )}
            {whole.error !== null && (
              <div className="state file-diff__state" role="alert">
                <ErrorMessage error={whole.error} />
              </div>
            )}
            {whole.data !== undefined && (
              <WholeFilePreview
                content={whole.data}
                path={contentPath}
                wrap={wrap}
                markdownLabel={
                  mode === "preview"
                    ? t("diff.previewRegion", { path: contentPath })
                    : undefined
                }
                fetching={whole.isFetching}
                expanded={expanded}
                onExpand={() => {
                  expandFile(path);
                }}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
