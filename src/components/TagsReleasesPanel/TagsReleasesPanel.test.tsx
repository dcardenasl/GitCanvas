// @vitest-environment jsdom
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReleaseListIpc, ReleaseSource } from "../../bindings";
import type { PendingReleaseAction } from "../../state/releases";
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  releases: null as ReleaseListIpc | null,
  source: null as ReleaseSource | null,
  isLoading: false,
  error: null as Error | null,
  pendingAction: null as PendingReleaseAction | null,
  releaseView: null as { releaseId: string } | null,
  openRelease: vi.fn(),
  refetchReleases: vi.fn(),
}));

vi.mock("../../state/workspace", () => ({
  useActiveRepository: () => ({ path: "/repo", name: "repo" }),
  useNavigation: (select: (navigation: unknown) => unknown) =>
    select({ releaseView: mocks.releaseView }),
  useNavigationActions: () => ({ openRelease: mocks.openRelease }),
}));
vi.mock("../../state/releases", () => ({
  useReleases: () => ({
    data: mocks.releases,
    isLoading: mocks.isLoading,
    isFetching: false,
    isError: mocks.error !== null,
    error: mocks.error,
    refetch: mocks.refetchReleases,
  }),
  useReleaseSource: () => ({
    data: mocks.source ?? undefined,
  }),
  usePendingReleaseAction: () => mocks.pendingAction,
}));

import { TagsReleasesPanel } from "./TagsReleasesPanel";

const releaseList: ReleaseListIpc = {
  source: { github: { owner: "example", name: "project" } },
  capabilities: {
    releases: true,
    remote_tag_detail: true,
    asset_download: true,
    asset_size: true,
    asset_digest: true,
    prerelease_flag: true,
    upcoming_flag: true,
  },
  entries: [
    {
      kind: "release",
      release: {
        id: "1",
        tag_name: "v2.0",
        name: "Version 2",
        notes: "Hidden in list",
        html_url: "https://github.com/example/project/releases/tag/v2.0",
        prerelease: false,
        published_at: "2026-11-22T10:00:00Z",
        upcoming: false,
      },
      local_tag: null,
    },
    {
      kind: "release",
      release: {
        id: "2",
        tag_name: "v1.0",
        name: null,
        notes: "Also hidden",
        html_url: "https://github.com/example/project/releases/tag/v1.0",
        prerelease: false,
        published_at: "2025-11-22T10:00:00Z",
        upcoming: false,
      },
      local_tag: null,
    },
    {
      kind: "local_tag",
      tag: {
        name: "local-only",
        target: "b".repeat(40),
        commit_id: "b".repeat(40),
        is_annotated: true,
        commit_time: null,
      },
    },
  ],
  truncated: false,
  local_tags_available: true,
  cached_at: null,
  rate_limit_reset: null,
};

beforeEach(() => {
  cleanup();
  mocks.releases = releaseList;
  mocks.source = releaseList.source;
  mocks.isLoading = false;
  mocks.error = null;
  mocks.pendingAction = null;
  mocks.releaseView = null;
  mocks.openRelease.mockReset();
  mocks.refetchReleases.mockReset();
});
afterEach(cleanup);

describe("TagsReleasesPanel", () => {
  it("asks for the GitLab token after a GitLab access failure", () => {
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.error = Object.assign(new Error("GitLab rejected the credential"), {
      kind: "Auth",
    });
    mocks.pendingAction = { kind: "getReleases", repositoryPath: "/repo" };

    renderWithQueryClient(<TagsReleasesPanel />);

    expect(
      screen.getByLabelText("Token de acceso personal de GitLab"),
    ).toBeInstanceOf(HTMLInputElement);
    expect(
      screen.getByText("Guarda un token de GitLab para reanudar esta acción."),
    ).toBeTruthy();
  });

  it("offers GitLab access recovery when a private project is hidden as not found", () => {
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.error = Object.assign(new Error("GitLab project was not found"), {
      kind: "NotFound",
    });
    mocks.pendingAction = { kind: "getReleases", repositoryPath: "/repo" };

    renderWithQueryClient(<TagsReleasesPanel />);

    expect(
      screen.getByLabelText("Token de acceso personal de GitLab"),
    ).toBeInstanceOf(HTMLInputElement);
    expect(
      screen.queryByRole("button", { name: "Reintentar releases" }),
    ).toBeNull();
  });

  it("lists published releases compactly and marks the newest stable release", () => {
    renderWithQueryClient(<TagsReleasesPanel />);
    const list = screen.getByRole("list", { name: "Etiquetas y releases" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Version 2")).toBeTruthy();
    expect(screen.getByText("v2.0")).toBeTruthy();
    expect(screen.getByText("Más reciente")).toBeTruthy();
    expect(screen.queryByText("Hidden in list")).toBeNull();
    expect(screen.queryByText("local-only")).toBeNull();
  });

  it("keeps cached and truncated scope visible beside the latest candidate", () => {
    mocks.releases = {
      ...releaseList,
      truncated: true,
      cached_at: "1795497990",
      rate_limit_reset: "1795498021",
    };
    renderWithQueryClient(<TagsReleasesPanel />);

    expect(screen.getByText("Más reciente")).toBeTruthy();
    expect(
      screen
        .getAllByRole("status")
        .some((status) =>
          status.textContent.includes("datos guardados de releases"),
        ),
    ).toBe(true);
    expect(
      screen.getByText("Se muestran solo los primeros 1.000 releases."),
    ).toBeTruthy();
  });

  it("opens the selected release in the central view", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<TagsReleasesPanel />);
    await user.click(screen.getByRole("button", { name: /Version 2/ }));
    expect(mocks.openRelease).toHaveBeenCalledWith("1");
  });

  it("folds the release list while retaining its labeled section control", async () => {
    const user = userEvent.setup();
    const collapse = vi.fn();
    renderWithQueryClient(
      <TagsReleasesPanel collapsed={false} onCollapse={collapse} />,
    );
    await user.click(
      screen.getByRole("button", { name: "Etiquetas y releases" }),
    );
    expect(collapse).toHaveBeenCalledOnce();
  });

  it("shows loading, empty and typed offline states", () => {
    mocks.isLoading = true;
    mocks.releases = null;
    const { rerender } = renderWithQueryClient(<TagsReleasesPanel />);
    expect(screen.getByText("Cargando releases…").textContent).toBe(
      "Cargando releases…",
    );
    mocks.isLoading = false;
    mocks.releases = { ...releaseList, entries: [] };
    rerender(<TagsReleasesPanel />);
    expect(screen.getByRole("status").textContent).toBe(
      "No se encontraron releases publicados.",
    );
    cleanup();
    mocks.releases = null;
    mocks.error = Object.assign(new Error("offline"), { kind: "Offline" });
    renderWithQueryClient(<TagsReleasesPanel />);
    expect(screen.getByText("El dispositivo está sin conexión")).toBeTruthy();
  });

  it("shows a neutral status instead of an error for an unsupported source", () => {
    mocks.releases = null;
    mocks.error = Object.assign(new Error("unsupported"), {
      kind: "UnsupportedSource",
    });
    renderWithQueryClient(<TagsReleasesPanel />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: /Reintentar/ })).toBeNull();
    expect(
      screen.getByText(/no tiene un proveedor de releases compatible/),
    ).toBeTruthy();
  });
});
