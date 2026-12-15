import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { StashView } from "../../state/stashNavigation";
import { useNavigationActions } from "../../state/workspace";
import { getStashFileContent, getStashFileDiff } from "../../lib/ipc";
import { queryKeys } from "../../state/queryKeys";
import { shouldProbeImage, useStashImage } from "../../state/image";
import type { ImageVersion } from "../../bindings";
import { DiffViewer } from "../DiffViewer";
import { WholeFilePreview } from "../FileDiffView/WholeFilePreview";
import {
  FileViewerHeader,
  FileViewerWrap,
} from "../FileDiffView/FileViewerHeader";
import { ErrorMessage } from "../ErrorMessage";
import { focusStashControl } from "./metadata";
import { ImageCompare } from "../ImageCompare";
import { isMarkdownPath } from "../Markdown/isMarkdownPath";
import "../FileDiffView/FileDiffView.css";

/** Reads exact immutable versions, with no current-HEAD or working-tree queries. */
export function StashFileView({
  root,
  view,
}: {
  readonly root: string;
  readonly view: StashView;
}) {
  const { t } = useTranslation(["stash", "common", "files"]);
  const { updateStash } = useNavigationActions();
  const [wrap, setWrap] = useState(true);
  const id = view.entry.stash_id;
  const selected = view.file;
  const key = selected?.key ?? "";
  const ready = selected !== null && view.fileMode === view.mode;
  const request = { stash_id: id, mode: view.mode, file_key: key };
  const path = selected?.file.path ?? "";
  const probeImage =
    selected !== null &&
    shouldProbeImage({ path, omitted: selected.file.omitted ?? null });
  const [imageExpansion, setImageExpansion] = useState<{
    key: string;
    previous: boolean;
    saved: boolean;
  }>({ key: "", previous: false, saved: false });
  const expandImage = (version: ImageVersion) => {
    setImageExpansion((current) => ({
      key,
      previous:
        (current.key === key && current.previous) || version === "previous",
      saved: (current.key === key && current.saved) || version === "saved",
    }));
  };
  const previousImageRequest =
    ready && probeImage
      ? { file: request, version: "previous" as const }
      : null;
  const savedImageRequest =
    ready && probeImage ? { file: request, version: "saved" as const } : null;
  const previousImage = useStashImage(
    root,
    previousImageRequest,
    imageExpansion.key === key && imageExpansion.previous,
  );
  const savedImage = useStashImage(
    root,
    savedImageRequest,
    imageExpansion.key === key && imageExpansion.saved,
  );
  const imageAvailable =
    previousImage.data?.outcome.kind === "image" ||
    savedImage.data?.outcome.kind === "image";
  const imagePending =
    (previousImageRequest !== null && previousImage.isPending) ||
    (savedImageRequest !== null && savedImage.isPending);
  const effectiveReading =
    view.reading === "auto"
      ? selected?.file.omitted === "Binary" && (imageAvailable || imagePending)
        ? "image"
        : "diff"
      : view.reading;
  const diff = useQuery({
    queryKey: queryKeys.stashDiff(root, id, view.mode, key, view.expanded),
    enabled: ready && effectiveReading === "diff",
    queryFn: () =>
      getStashFileDiff(root, { file: request, expand: view.expanded }),
    staleTime: Infinity,
  });
  const isPreview = view.reading === "preview";
  const side =
    view.reading === "previous" || (isPreview && selected?.saved === null)
      ? "previous"
      : "saved";
  const readsWhole =
    isPreview || view.reading === "previous" || view.reading === "saved";
  const whole = useQuery({
    queryKey: queryKeys.stashContent(
      root,
      id,
      view.mode,
      key,
      side,
      view.expanded,
    ),
    enabled: ready && readsWhole,
    queryFn: () =>
      getStashFileContent(root, { file: request, side, expand: view.expanded }),
    staleTime: Infinity,
  });
  const current = effectiveReading === "diff" ? diff : whole;
  const expand = () => {
    updateStash(id, (state) => ({ ...state, expanded: true }));
  };
  const back = () => {
    updateStash(id, (state) => ({ ...state, center: "graph" }));
    focusStashControl("[data-stash-close]");
  };
  return (
    <section className="file-diff" aria-label={path}>
      <FileViewerHeader
        path={
          selected?.file.old_path ? `${selected.file.old_path} → ${path}` : path
        }
        summary={`${id.slice(0, 12)} · ${t(view.mode)} · ${t("readonly")}`}
        back={
          <button
            className="button"
            type="button"
            data-stash-back
            onClick={back}
          >
            {t("back")}
          </button>
        }
        views={
          <div
            className="segmented"
            role="group"
            aria-label={t("files:diff.modeLabel")}
          >
            <button
              type="button"
              className="segmented__option"
              aria-pressed={effectiveReading === "diff"}
              disabled={!ready}
              onClick={() => {
                updateStash(id, (state) => ({
                  ...state,
                  reading: "diff",
                  expanded: false,
                }));
              }}
            >
              {t("files:diff.modeChanges")}
            </button>
            {ready && isMarkdownPath(path) && (
              <button
                type="button"
                className="segmented__option"
                aria-pressed={isPreview}
                onClick={() => {
                  updateStash(id, (state) => ({
                    ...state,
                    reading: "preview",
                  }));
                }}
              >
                {t("files:diff.modePreview")}
              </button>
            )}
            {(["previous", "saved"] as const).map((reading) => (
              <button
                type="button"
                className="segmented__option"
                key={reading}
                aria-pressed={effectiveReading === reading}
                disabled={!ready || selected[reading] === null}
                onClick={() => {
                  updateStash(id, (state) => ({
                    ...state,
                    reading,
                    expanded: false,
                  }));
                }}
              >
                {t(reading)}
              </button>
            ))}
            {imageAvailable && (
              <button
                type="button"
                className="segmented__option"
                aria-pressed={effectiveReading === "image"}
                onClick={() => {
                  updateStash(id, (state) => ({ ...state, reading: "image" }));
                }}
              >
                {t("files:diff.modeImage")}
              </button>
            )}
          </div>
        }
        actions={
          effectiveReading !== "image" &&
          !isPreview && (
            <FileViewerWrap
              pressed={wrap}
              onToggle={() => {
                setWrap((on) => !on);
              }}
            />
          )
        }
      />
      <div className="file-diff__body">
        {(selected?.previous?.path_lossy === true ||
          selected?.saved?.path_lossy === true) && (
          <p className="diff-viewer__notice">{t("lossy")}</p>
        )}
        {(!ready || (effectiveReading !== "image" && current.isPending)) && (
          <p className="state" role="status">
            {t("loading")}
          </p>
        )}
        {ready && current.error !== null && (
          <div className="state" role="alert">
            <p>{t("unavailable")}</p>
            <ErrorMessage error={current.error} />
            <button
              type="button"
              className="button"
              onClick={() => {
                void current.refetch();
              }}
            >
              {t("common:actions.retry")}
            </button>
          </div>
        )}
        {ready && effectiveReading === "image" && (
          <ImageCompare
            path={path}
            previous={previousImage.data?.outcome ?? null}
            saved={savedImage.data?.outcome ?? null}
            previousLoading={
              previousImageRequest !== null && previousImage.isPending
            }
            savedLoading={savedImageRequest !== null && savedImage.isPending}
            previousError={previousImage.error}
            savedError={savedImage.error}
            previousExpanded={
              imageExpansion.key === key && imageExpansion.previous
            }
            savedExpanded={imageExpansion.key === key && imageExpansion.saved}
            onExpand={expandImage}
          />
        )}
        {ready &&
          effectiveReading === "diff" &&
          diff.data !== undefined &&
          (diff.data.entry.preview_unavailable !== null ? (
            <p className="diff-viewer__notice">
              {t(diff.data.entry.preview_unavailable)}
            </p>
          ) : (
            <DiffViewer
              file={{ ...diff.data.entry.file, patch: diff.data.patch }}
              wrap={wrap}
              expanding={diff.isFetching}
              onExpand={expand}
            />
          ))}
        {ready && readsWhole && whole.data !== undefined && (
          <>
            {whole.data.version !== null && (
              <p className="diff-viewer__notice">
                {t("sourcePath", { path: whole.data.version.path })} ·{" "}
                <code>{whole.data.version.commit_id.slice(0, 12)}</code>
                {whole.data.version.path_lossy && <> · {t("lossy")}</>}
              </p>
            )}
            {whole.data.outcome.kind === "available" ? (
              <WholeFilePreview
                content={whole.data.outcome.content}
                path={whole.data.version?.path ?? path}
                wrap={wrap}
                markdownLabel={
                  isPreview
                    ? t("files:diff.previewRegion", {
                        path: whole.data.version?.path ?? path,
                      })
                    : undefined
                }
                expanded={view.expanded}
                fetching={whole.isFetching}
                onExpand={expand}
              />
            ) : (
              <p className="diff-viewer__notice">
                {t(whole.data.outcome.reason)}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
