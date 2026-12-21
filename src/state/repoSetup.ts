import { useMutation, useQuery } from "@tanstack/react-query";

import { commands } from "../bindings";
import type {
  AppError,
  ConnectOutcome,
  CreateRepositoryOutcome,
  InitOutcome,
  PushOutcome,
  RepositoryOwner,
  RepositoryOwners,
  RemoteSetup,
} from "../bindings";
import { errorMessage } from "../lib/errors";
import { projectName } from "./projectNames";
import { queryKeys } from "./queryKeys";

/** Longest repository name the dialog accepts (CR-D9). */
export const MAX_NAME_LENGTH = 100;

/** Sentinel `<select>` value that reveals the manual organization input. */
export const OTHER_ORGANIZATION_VALUE = "__other__";

/** Where a newly initialized repository will live. */
export type NewRepositoryMode = "local" | "github";

/** The name proposed for a new repository: the folder's own name. */
export function suggestRepositoryName(folder: string): string {
  return projectName(folder);
}

/** Visibility the dialog starts with: private (CR-D4). */
export const DEFAULT_PRIVATE = true;

/**
 * Whether `name` passes the conservative local check (CR-D9).
 *
 * The backend validates again; this only decides whether to offer the button.
 */
export function isValidRepositoryName(name: string): boolean {
  return (
    name.length >= 1 &&
    name.length <= MAX_NAME_LENGTH &&
    /^[A-Za-z0-9._-]+$/.test(name) &&
    name !== "." &&
    name !== ".." &&
    !name.toLowerCase().endsWith(".git")
  );
}

/** Where a repository would be created, from the form's two owner controls. */
export function chooseOwner(
  selected: string,
  typedOrganization: string,
): RepositoryOwner {
  const typed = typedOrganization.trim();
  if (typed !== "") return { kind: "Organization", login: typed };
  return selected === ""
    ? { kind: "Account" }
    : { kind: "Organization", login: selected };
}

/**
 * Resolves the target owner from the unified `<select>` (`""` = account,
 * `OTHER_ORGANIZATION_VALUE` = manual input, otherwise an organization login).
 * Returns `null` when "Another organization…" is selected with an empty input.
 */
export function resolveSelectedOwner(
  selected: string,
  typedOrganization: string,
): RepositoryOwner | null {
  if (selected === OTHER_ORGANIZATION_VALUE) {
    const typed = typedOrganization.trim();
    return typed === "" ? null : { kind: "Organization", login: typed };
  }
  return selected === ""
    ? { kind: "Account" }
    : { kind: "Organization", login: selected };
}

/** The `owner/name` the summary shows for a destination. */
export function summaryTarget(
  owner: RepositoryOwner,
  account: string,
  name: string,
): string {
  return `${owner.kind === "Account" ? account : owner.login}/${name}`;
}

/** What the first-push control may do for a repository (CR-D5, CR-D6). */
export type PushOffer =
  /** There is no `origin` to push to; connecting one comes first. */
  | "noOrigin"
  /** `origin` exists but the branch has no commit: explain, do not offer. */
  | "needsCommit"
  /** Offer the push, behind a confirmation. */
  | "ready";

/** Decides the first-push offer from what the repository has. */
export function pushOffer(
  originUrl: string | null,
  hasCommits: boolean,
): PushOffer {
  if (originUrl === null) return "noOrigin";
  return hasCommits ? "ready" : "needsCommit";
}

/** A backend failure of a creation, with the address to connect if any. */
export class CreateRepositoryFailure extends Error {
  readonly kind: AppError["kind"];
  readonly cloneUrl: string | null;

  constructor(error: AppError, cloneUrl: string | null) {
    super(errorMessage(error));
    this.kind = error.kind;
    this.cloneUrl = cloneUrl;
  }
}

/** A backend failure raised as an `Error` so it reads like every other one. */
class SetupFailure extends Error {
  readonly kind: AppError["kind"];

  constructor(error: AppError) {
    super(errorMessage(error));
    this.kind = error.kind;
  }
}

async function unwrap<T>(
  response: Promise<
    { status: "ok"; data: T } | { status: "error"; error: AppError }
  >,
): Promise<T> {
  const value = await response;
  if (value.status === "error") throw new SetupFailure(value.error);
  return value.data;
}

/** Turns a folder into a repository without commits and authorizes it. */
export function initRepository(path: string): Promise<InitOutcome> {
  return unwrap(commands.initRepository(path));
}

/** Adds `origin`, or reports the one that exists without writing. */
export function connectOrigin(
  path: string,
  url: string,
): Promise<ConnectOutcome> {
  return unwrap(commands.connectOrigin(path, url));
}

/** Pushes the current branch to `origin` and sets its upstream. */
export function pushFirst(path: string): Promise<PushOutcome> {
  return unwrap(commands.pushFirst(path));
}

/** Reads the current authorized repository's safe push destination snapshot. */
export function useRemoteSetup(root: string | null) {
  const query = useQuery<RemoteSetup>({
    queryKey: queryKeys.remoteSetup(root),
    queryFn: () => {
      if (root === null) throw new Error("Repository root is required");
      return unwrap(commands.getRemoteSetup(root));
    },
    enabled: root !== null,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  // React Query retains data after a failed refetch. A destination snapshot
  // must stop being actionable as soon as it can no longer be refreshed.
  return query.isError ? { ...query, data: undefined } : query;
}

/** Asks once to create the repository; never retried here. */
export async function createRepository(
  path: string,
  owner: RepositoryOwner,
  name: string,
  isPrivate: boolean,
): Promise<CreateRepositoryOutcome> {
  const value = await commands.createGithubRepository(
    path,
    owner,
    name,
    isPrivate,
  );
  if (value.status === "error") {
    throw new CreateRepositoryFailure(value.error.error, value.error.clone_url);
  }
  return value.data;
}

/**
 * The destinations for the create dialog.
 *
 * Read only while the dialog is open and dropped as soon as it closes: no
 * cache, no disk (CR-D15), and no retry that could look like a second attempt.
 */
export function useRepositoryOwners(enabled: boolean) {
  return useQuery<RepositoryOwners>({
    queryKey: ["repository-owners"],
    queryFn: () => unwrap(commands.githubRepositoryOwners()),
    enabled,
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Initializing a local folder as a repository as a mutation. */
export function useInitRepository() {
  return useMutation({
    mutationFn: (path: string) => initRepository(path),
    retry: false,
  });
}

/** The create request as a mutation, which never retries on its own. */
export function useCreateRepository(path: string) {
  return useMutation({
    mutationFn: (request: {
      readonly path?: string;
      readonly owner: RepositoryOwner;
      readonly name: string;
      readonly isPrivate: boolean;
    }) =>
      createRepository(
        request.path ?? path,
        request.owner,
        request.name,
        request.isPrivate,
      ),
    retry: false,
  });
}

/** Connecting `origin` to an address as a mutation. */
export function useConnectOrigin(path: string) {
  return useMutation({
    mutationFn: (
      request: string | { readonly path: string; readonly url: string },
    ) =>
      typeof request === "string"
        ? connectOrigin(path, request)
        : connectOrigin(request.path, request.url),
    retry: false,
  });
}

/** The first push as a mutation. */
export function usePushFirst(path: string) {
  return useMutation({
    mutationFn: () => pushFirst(path),
    retry: false,
  });
}
