import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";

import type { CloneProgressEvent } from "../../bindings";
import {
  cloneGithubRepository,
  forgetGithubToken,
  hasGithubToken,
  listGithubRepositories,
  onCloneProgress,
  openExternalUrl,
  storeGithubToken,
} from "../../lib/ipc";
import { openProjectAt } from "../../state/openProject";
import { queryKeys } from "../../state/queryKeys";
import { useWorkspace } from "../../state/workspace";
import { ErrorMessage } from "../ErrorMessage";

import "./GitHubPicker.css";

/** How many repositories GitHub's listing is cut at before it says so. */
const REPOSITORY_LIST_LIMIT = 1000;

const GITHUB_TOKEN_URL =
  "https://github.com/settings/tokens/new?description=GitCanvas&scopes=repo";

type VisibilityFilter = "all" | "private" | "public";

/** Human-readable transfer progress for an in-flight clone. */
function progressLabel(
  t: TFunction<"github">,
  progress: CloneProgressEvent,
): string {
  const megabytes = Number(progress.received_bytes) / (1024 * 1024);
  if (progress.total_objects === 0) {
    // GitHub is still counting objects; a percentage would be a lie.
    return t("progress.preparing", { megabytes });
  }
  return t("progress.transfer", {
    ratio: progress.received_objects / progress.total_objects,
    megabytes,
  });
}

/** Leaves the GitHub view for the projects, without cloning anything. */
function BackButton({ onClose }: { readonly onClose: () => void }) {
  const { t } = useTranslation("github");
  return (
    <button
      type="button"
      className="button github-picker__back"
      onClick={onClose}
    >
      {t("back")}
    </button>
  );
}

/** Signs in to GitHub, lists repositories with search/filters and clones the chosen one. */
export function GitHubPicker({ onClose }: { readonly onClose: () => void }) {
  const { t } = useTranslation("github");
  const queryClient = useQueryClient();

  const [token, setToken] = useState("");
  const [progress, setProgress] = useState<CloneProgressEvent | null>(null);
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("all");
  const [linkError, setLinkError] = useState<unknown>(null);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);

  const tabs = useWorkspace((state) => state.tabs);
  const recents = useWorkspace((state) => state.recents);
  const favorites = useWorkspace((state) => state.favorites);

  const signedIn = useQuery({
    queryKey: queryKeys.githubToken(),
    queryFn: hasGithubToken,
  });

  const repositories = useQuery({
    queryKey: queryKeys.githubRepositories(),
    enabled: signedIn.data === true,
    queryFn: listGithubRepositories,
  });

  useEffect(() => {
    // The listener outlives a render, so it is torn down on unmount rather
    // than left accumulating one subscription per re-render.
    const unlisten = onCloneProgress((event) => {
      setProgress(event.payload);
    });
    return () => {
      void unlisten.then((stop) => {
        stop();
      });
    };
  }, []);

  const signIn = useMutation({
    mutationFn: (value: string) => storeGithubToken(value.trim()),
    onSuccess: () => {
      setToken("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.github() });
      void queryClient.invalidateQueries({ queryKey: ["repository-owners"] });
    },
  });

  const signOut = useMutation({
    mutationFn: forgetGithubToken,
    onSuccess: () => {
      setConfirmingDisconnect(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.github() });
      void queryClient.invalidateQueries({ queryKey: ["repository-owners"] });
    },
  });

  const clone = useMutation({
    mutationFn: ({ name }: { name: string }) => cloneGithubRepository(name),
    onSuccess: async (cloned) => {
      setProgress(null);
      await openProjectAt(cloned.path);
      onClose();
    },
  });

  const allRepositories = useMemo(
    () => repositories.data?.repositories ?? [],
    [repositories.data?.repositories],
  );

  const owners = useMemo(() => {
    const unique = new Set<string>();
    for (const repo of allRepositories) {
      const owner = repo.full_name.split("/")[0];
      if (owner) unique.add(owner);
    }
    return [...unique].sort((a, b) => a.localeCompare(b));
  }, [allRepositories]);

  const filteredRepositories = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allRepositories.filter((repo) => {
      if (ownerFilter !== "" && !repo.full_name.startsWith(`${ownerFilter}/`)) {
        return false;
      }
      if (visibilityFilter === "private" && !repo.private) return false;
      if (visibilityFilter === "public" && repo.private) return false;
      if (query === "") return true;
      return (
        repo.full_name.toLowerCase().includes(query) ||
        (repo.description?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [allRepositories, ownerFilter, search, visibilityFilter]);

  const hasActiveFilters =
    search.trim() !== "" || ownerFilter !== "" || visibilityFilter !== "all";

  const localStatusOf = (fullName: string): "open" | "recent" | null => {
    const repoSlug = fullName.split("/")[1]?.toLowerCase();
    const joinedSlug = fullName.replace("/", "_").toLowerCase();
    const matches = (path: string) => {
      const folder = path.split(/[\\/]/).pop()?.toLowerCase() ?? "";
      return folder === repoSlug || folder === joinedSlug;
    };
    if (tabs.some((tab) => matches(tab.repository.path))) return "open";
    if (recents.some(matches) || favorites.some(matches)) return "recent";
    return null;
  };

  if (signedIn.isPending) {
    return (
      <div className="github-picker">
        <div className="github-picker__container">
          <BackButton onClose={onClose} />
          <p className="github-picker__hint" role="status">
            {t("connect.checking")}
          </p>
        </div>
      </div>
    );
  }

  if (signedIn.data !== true) {
    return (
      <div className="github-picker">
        <div className="github-picker__container">
          <BackButton onClose={onClose} />
          <section className="github-picker__card">
            <h2 className="github-picker__title">{t("connect.title")}</h2>
            <p className="github-picker__hint">
              <Trans
                t={t}
                i18nKey="connect.hint"
                components={{ code: <code /> }}
              />
            </p>
            <div>
              <button
                type="button"
                className="button button--accent"
                onClick={() => {
                  setLinkError(null);
                  void openExternalUrl(GITHUB_TOKEN_URL).catch(
                    (cause: unknown) => {
                      setLinkError(cause);
                    },
                  );
                }}
              >
                {t("connect.createToken")}
              </button>
            </div>
            {linkError !== null && (
              <div className="github-picker__error" role="alert">
                <ErrorMessage error={linkError} />
              </div>
            )}
            {signedIn.error !== null && (
              <div className="github-picker__error" role="alert">
                <ErrorMessage error={signedIn.error} />
              </div>
            )}
            <form
              className="github-picker__form"
              onSubmit={(event) => {
                event.preventDefault();
                signIn.mutate(token);
              }}
            >
              <input
                className="github-picker__input"
                type="password"
                value={token}
                placeholder="ghp_…"
                aria-label={t("connect.tokenLabel")}
                onChange={(event) => {
                  setToken(event.currentTarget.value);
                }}
              />
              <button
                type="submit"
                className="button button--primary"
                disabled={token.trim() === "" || signIn.isPending}
              >
                {signIn.isPending
                  ? t("connect.verifying")
                  : t("connect.submit")}
              </button>
            </form>
            {signIn.error !== null && (
              <div className="github-picker__error" role="alert">
                <ErrorMessage error={signIn.error} />
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="github-picker">
      <div className="github-picker__container">
        <BackButton onClose={onClose} />
        <header className="github-picker__header">
          <div className="github-picker__heading">
            <h2 className="github-picker__title">{t("list.title")}</h2>
            {allRepositories.length > 0 && (
              <span className="github-picker__count">
                {t("list.count", {
                  shown: filteredRepositories.length,
                  total: allRepositories.length,
                })}
              </span>
            )}
          </div>
          <div className="github-picker__header-actions">
            <button
              type="button"
              className="button"
              disabled={repositories.isFetching || clone.isPending}
              onClick={() => {
                void repositories.refetch();
              }}
            >
              {t("list.refresh")}
            </button>
            {confirmingDisconnect ? (
              <>
                <button
                  type="button"
                  className="button button--destructive"
                  disabled={signOut.isPending || clone.isPending}
                  onClick={() => {
                    signOut.mutate();
                  }}
                >
                  {t("list.confirmDisconnect")}
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={signOut.isPending}
                  onClick={() => {
                    setConfirmingDisconnect(false);
                  }}
                >
                  {t("list.cancelDisconnect")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="button button--danger-subtle"
                disabled={signOut.isPending || clone.isPending}
                onClick={() => {
                  setConfirmingDisconnect(true);
                }}
              >
                {t("list.disconnect")}
              </button>
            )}
          </div>
        </header>

        {allRepositories.length > 0 && (
          <div className="github-picker__filters">
            <input
              type="search"
              className="github-picker__search"
              value={search}
              placeholder={t("list.searchPlaceholder")}
              aria-label={t("list.searchLabel")}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
              }}
            />
            {owners.length > 1 && (
              <select
                className="github-picker__select"
                value={ownerFilter}
                aria-label={t("list.ownerFilter")}
                onChange={(event) => {
                  setOwnerFilter(event.currentTarget.value);
                }}
              >
                <option value="">{t("list.allOwners")}</option>
                {owners.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
            )}
            <select
              className="github-picker__select"
              value={visibilityFilter}
              aria-label={t("list.visibilityFilter")}
              onChange={(event) => {
                setVisibilityFilter(
                  event.currentTarget.value as VisibilityFilter,
                );
              }}
            >
              <option value="all">{t("list.allVisibility")}</option>
              <option value="private">{t("list.privateOnly")}</option>
              <option value="public">{t("list.publicOnly")}</option>
            </select>
          </div>
        )}

        {repositories.isPending && (
          <p className="github-picker__hint" role="status">
            {t("list.loading")}
          </p>
        )}

        {repositories.error !== null && (
          <div className="github-picker__error" role="alert">
            <ErrorMessage error={repositories.error} />
          </div>
        )}

        {clone.isPending && (
          <p className="github-picker__hint" role="status">
            {t("list.cloning")}{" "}
            {progress !== null && progressLabel(t, progress)}
          </p>
        )}

        {clone.error !== null && (
          <div className="github-picker__error" role="alert">
            <ErrorMessage error={clone.error} />
          </div>
        )}

        {repositories.data?.truncated === true && (
          <p className="github-picker__hint" role="status">
            {t("list.truncated", { limit: REPOSITORY_LIST_LIMIT })}
          </p>
        )}

        {!repositories.isPending &&
          repositories.error === null &&
          allRepositories.length === 0 && (
            <p className="github-picker__hint">{t("list.empty")}</p>
          )}

        {allRepositories.length > 0 && filteredRepositories.length === 0 && (
          <div className="github-picker__empty">
            <p className="github-picker__hint">{t("list.emptyFilter")}</p>
            {hasActiveFilters && (
              <button
                type="button"
                className="button button--accent"
                onClick={() => {
                  setSearch("");
                  setOwnerFilter("");
                  setVisibilityFilter("all");
                }}
              >
                {t("list.clearFilters")}
              </button>
            )}
          </div>
        )}

        <ul className="github-picker__list">
          {filteredRepositories.map((repo) => {
            const localStatus = localStatusOf(repo.full_name);
            return (
              <li key={repo.full_name} className="github-picker__item">
                <div className="github-picker__item-main">
                  <div className="github-picker__item-title">
                    <span className="github-picker__name">
                      {repo.full_name}
                    </span>
                    <span
                      className={
                        repo.private
                          ? "github-picker__badge github-picker__badge--private"
                          : "github-picker__badge github-picker__badge--public"
                      }
                    >
                      {repo.private ? t("list.private") : t("list.public")}
                    </span>
                    <span className="github-picker__branch">
                      {repo.default_branch}
                    </span>
                    {localStatus === "open" && (
                      <span className="github-picker__badge github-picker__badge--local">
                        {t("list.badgeOpen")}
                      </span>
                    )}
                    {localStatus === "recent" && (
                      <span className="github-picker__badge">
                        {t("list.badgeRecent")}
                      </span>
                    )}
                  </div>
                  {repo.description !== null && (
                    <span className="github-picker__description">
                      {repo.description}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="button github-picker__clone"
                  disabled={clone.isPending}
                  onClick={() => {
                    clone.mutate({ name: repo.full_name });
                  }}
                >
                  {clone.isPending && clone.variables.name === repo.full_name
                    ? t("list.cloning")
                    : t("list.clone")}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
