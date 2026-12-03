// @vitest-environment jsdom
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ReleaseAssetListIpc,
  ReleaseListIpc,
  ReleaseSource,
} from "../../bindings";
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  releases: null as ReleaseListIpc | null,
  source: null as ReleaseSource | null,
  releasesError: null as Error | null,
  assets: null as ReleaseAssetListIpc | null,
  download: vi.fn(),
  openExternalUrl: vi.fn(),
  storeGithubToken: vi.fn(),
  storeGitlabToken: vi.fn(),
  closeRelease: vi.fn(),
}));
vi.mock("../../lib/ipc", () => ({
  openExternalUrl: mocks.openExternalUrl,
  storeGithubToken: mocks.storeGithubToken,
  storeGitlabToken: mocks.storeGitlabToken,
}));
vi.mock("../../state/workspace", () => ({
  useNavigationActions: () => ({ closeRelease: mocks.closeRelease }),
}));
vi.mock("../../state/releases", () => ({
  useReleases: () => ({
    data: mocks.releases,
    isLoading: false,
    isFetching: false,
    isError: mocks.releasesError !== null,
    error: mocks.releasesError,
    refetch: vi.fn(),
  }),
  useReleaseSource: () => ({
    data: mocks.source ?? undefined,
  }),
  useReleaseAssets: () => ({
    data: mocks.assets,
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePendingReleaseAction: () => null,
  useReleaseDownloadProgress: vi.fn(),
  useFetchReleaseTag: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
    error: null,
    reset: vi.fn(),
  }),
  useDownloadReleaseAsset: () => ({
    mutateAsync: mocks.download,
    isPending: false,
    error: null,
  }),
  useCancelReleaseTransfer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useReleaseTransfers: () => [],
  discardPendingReleaseAction: vi.fn(),
  releaseQueryKey: { releases: (root: string) => ["releases", root] },
}));

const releaseData: ReleaseListIpc = {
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
        id: "release-id-exact",
        tag_name: "v1.0.0",
        name: "Stable release",
        notes:
          '## Highlights\n\n[Pull request](https://github.com/example/project/pull/1)\n\nhttps://docs.example.test/guide\n\n[Full Changelog](../compare/v0.8.0...v1.0.0)\n\n[Unsafe](javascript:alert(1)) and [HTTP](http://example.test)\n\n<img src="https://remote.invalid/pixel.png">\n\nRelease notes',
        html_url: "https://github.com/example/project/releases/tag/v1.0.0",
        prerelease: false,
        published_at: "2026-11-22T10:00:00Z",
        upcoming: false,
      },
      local_tag: null,
    },
  ],
  truncated: false,
  local_tags_available: false,
  cached_at: null,
  rate_limit_reset: null,
};
const assets: ReleaseAssetListIpc = {
  source: releaseData.source,
  release_id: "release-id-exact",
  truncated: false,
  assets: [
    {
      id: "9007199254740993",
      name: "archive.zip",
      size: "128",
      sha256: null,
      download_available: true,
      open_url: null,
    },
  ],
};

import { ReleaseDetailView } from "./ReleaseDetailView";
import { ReleaseAccessForm } from "./ReleaseAccessForm";

beforeEach(() => {
  cleanup();
  mocks.assets = assets;
  mocks.releases = releaseData;
  mocks.source = releaseData.source;
  mocks.releasesError = null;
  mocks.download.mockReset().mockResolvedValue({ kind: "completed" });
  mocks.openExternalUrl.mockReset().mockResolvedValue(undefined);
  mocks.storeGithubToken
    .mockReset()
    .mockResolvedValue({ login: "user", name: null });
  mocks.storeGitlabToken.mockReset().mockResolvedValue(null);
  mocks.closeRelease.mockReset();
});
afterEach(cleanup);

describe("ReleaseDetailView", () => {
  it("saves a contextual GitLab access token to the GitLab account only", async () => {
    renderWithQueryClient(
      <ReleaseAccessForm
        repositoryPath="/repo"
        provider="gitlab"
        action={null}
        scope="detail"
        onSaved={vi.fn()}
      />,
    );
    await userEvent.type(
      screen.getByLabelText("Token de acceso personal de GitLab"),
      "gl-secret",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar token" }),
    );

    await waitFor(() => {
      expect(mocks.storeGitlabToken).toHaveBeenCalledWith("gl-secret");
    });
    expect(mocks.storeGithubToken).not.toHaveBeenCalled();
  });

  it("offers GitLab access recovery when release details return NotFound", () => {
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.releasesError = Object.assign(new Error("GitLab project not found"), {
      kind: "NotFound",
    });
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );

    expect(
      screen.getByLabelText("Token de acceso personal de GitLab"),
    ).toBeInstanceOf(HTMLInputElement);
  });

  it("previews Markdown and keeps unsafe destinations and remote images inert", () => {
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );
    expect(
      screen.getByRole("heading", { name: "Stable release" }),
    ).toBeTruthy();
    expect(screen.getByText("Más reciente")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Highlights" })).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Abrir en el navegador: https://github.com/example/project/pull/1",
      }),
    ).toBeTruthy();
    expect(document.querySelector(".release-detail__notes a")).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Abrir en el navegador: https://github.com/example/project/releases/compare/v0.8.0...v1.0.0",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Abrir en el navegador: https://docs.example.test/guide",
      }),
    ).toBeTruthy();
    expect(screen.getByText("javascript:alert(1)")).toBeTruthy();
    expect(screen.getByText("http://example.test")).toBeTruthy();
    expect(
      document.querySelector("img[src='https://remote.invalid/pixel.png']"),
    ).toBeNull();
    expect(document.querySelector(".release-detail__notes img")).toBeNull();
    expect(screen.getByText("archive.zip")).toBeTruthy();
  });

  it("uses GitLab link policy and marks upcoming releases without calling them latest", () => {
    const entry = releaseData.entries[0];
    if (entry?.kind !== "release") throw new Error("release fixture changed");
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.releases = {
      ...releaseData,
      source: mocks.source,
      capabilities: {
        ...releaseData.capabilities,
        prerelease_flag: false,
        upcoming_flag: true,
      },
      entries: [
        {
          ...entry,
          release: { ...entry.release, upcoming: true },
        },
      ],
    };
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );

    expect(screen.getByText("GitLab · Group/Project")).toBeTruthy();
    expect(screen.getByText("Próximo")).toBeTruthy();
    expect(screen.queryByText("Más reciente publicado")).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /Full Changelog.*compare\/v0\.8\.0/,
      }),
    ).toBeNull();
  });

  it("labels the latest published GitLab release and offers its missing remote tag", () => {
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.releases = {
      ...releaseData,
      source: mocks.source,
      local_tags_available: true,
      capabilities: {
        ...releaseData.capabilities,
        prerelease_flag: false,
        upcoming_flag: true,
      },
    };
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );

    expect(screen.getByText("Más reciente publicado")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Traer v1.0.0" })).toBeTruthy();
  });

  it("does not offer a GitHub remote tag action when its capability is absent", () => {
    mocks.releases = {
      ...releaseData,
      local_tags_available: true,
      capabilities: { ...releaseData.capabilities, remote_tag_detail: false },
    };
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );

    expect(screen.queryByRole("button", { name: "Traer v1.0.0" })).toBeNull();
  });

  it("keeps a relative GitLab release link inert", () => {
    const entry = releaseData.entries[0];
    if (entry?.kind !== "release") throw new Error("release fixture changed");
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.releases = {
      ...releaseData,
      source: mocks.source,
      entries: [
        {
          ...entry,
          release: {
            ...entry.release,
            notes: "[Full Changelog](../compare/v0.8.0...v1.0.0)",
          },
        },
      ],
    };
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );

    expect(screen.getByText("Full Changelog")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Full Changelog/ })).toBeNull();
  });

  it("uses provider capabilities to expose only external asset opening", async () => {
    const asset = assets.assets.at(0);
    if (asset === undefined) throw new Error("asset fixture changed");
    mocks.source = { gitlab: { path: "Group/Project" } };
    mocks.releases = {
      ...releaseData,
      source: mocks.source,
      capabilities: {
        ...releaseData.capabilities,
        asset_download: false,
        asset_size: false,
        asset_digest: false,
      },
    };
    mocks.assets = {
      ...assets,
      source: mocks.source,
      assets: [
        {
          ...asset,
          download_available: true,
          open_url: "https://example.test/release.zip",
        },
      ],
    };
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );

    expect(screen.queryByRole("button", { name: "Descargar" })).toBeNull();
    expect(screen.queryByText("Tamaño no disponible")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Abrir en el navegador" }),
    );
    expect(mocks.openExternalUrl).toHaveBeenCalledWith(
      "https://example.test/release.zip",
    );
  });

  it("opens Markdown HTTPS links only after an explicit button activation", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );
    expect(mocks.openExternalUrl).not.toHaveBeenCalled();
    const link = screen.getByRole("button", {
      name: "Abrir en el navegador: https://github.com/example/project/pull/1",
    });
    link.focus();
    await user.keyboard("{Enter}");
    expect(mocks.openExternalUrl).toHaveBeenCalledWith(
      "https://github.com/example/project/pull/1",
    );
  });

  it("shows a recoverable accessible error when the system browser cannot open a link", async () => {
    const user = userEvent.setup();
    mocks.openExternalUrl
      .mockRejectedValueOnce(new Error("browser unavailable"))
      .mockResolvedValueOnce(undefined);
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );
    const link = screen.getByRole("button", {
      name: "Abrir en el navegador: https://github.com/example/project/pull/1",
    });
    await user.click(link);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(
      screen.getByText(/No se pudo abrir este enlace en el navegador/),
    ).toBeTruthy();
    await waitFor(() => {
      expect(
        screen
          .getByRole("button", {
            name: "Abrir en el navegador: https://github.com/example/project/pull/1",
          })
          .matches(":disabled"),
      ).toBe(false);
    });
    await user.click(
      screen.getByRole("button", {
        name: "Abrir en el navegador: https://github.com/example/project/pull/1",
      }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
    expect(mocks.openExternalUrl).toHaveBeenCalledTimes(2);
  });

  it("downloads with exact release and asset identifiers after explicit selection", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("crypto", { randomUUID: () => "transfer-exact" });
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );
    await user.click(screen.getByRole("button", { name: "Descargar" }));
    expect(mocks.download).toHaveBeenCalledWith({
      releaseId: "release-id-exact",
      assetId: "9007199254740993",
      transferId: "transfer-exact",
    });
  });

  it("closes the release detail and restores the release row", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <ReleaseDetailView repositoryPath="/repo" releaseId="release-id-exact" />,
    );
    await user.click(screen.getByRole("button", { name: "Cerrar detalle" }));
    expect(mocks.closeRelease).toHaveBeenCalledOnce();
  });
});
