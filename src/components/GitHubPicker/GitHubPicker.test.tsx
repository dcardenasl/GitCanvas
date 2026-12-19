// @vitest-environment jsdom
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubRepository, GitHubRepositoryList } from "../../bindings";
import { createIpcMocks, renderWithQueryClient } from "../../test/test-utils";

const mockIpc = createIpcMocks([
  "hasGithubToken",
  "listGithubRepositories",
  "storeGithubToken",
  "cloneGithubRepository",
  "openRepository",
  "forgetGithubToken",
  "onCloneProgress",
  "openExternalUrl",
] as const);
const {
  hasGithubToken,
  listGithubRepositories,
  storeGithubToken,
  cloneGithubRepository,
  openRepository,
  forgetGithubToken,
  onCloneProgress,
  openExternalUrl,
} = mockIpc;

vi.mock("../../lib/ipc", () => mockIpc);

const { GitHubPicker } = await import("./GitHubPicker");
const { resetWorkspace, openTestProject } =
  await import("../../test/workspace");

const REPO: GitHubRepository = {
  full_name: "dcardenasl/gitcanvas",
  private: true,
  default_branch: "main",
  description: "Visual git client",
};

function repositoryList(
  repositories: GitHubRepository[] = [],
  truncated = false,
): GitHubRepositoryList {
  return { repositories, truncated };
}

function renderPicker(onClose = vi.fn()) {
  renderWithQueryClient(<GitHubPicker onClose={onClose} />);
  return onClose;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetWorkspace();
  onCloneProgress.mockImplementation(() => Promise.resolve(() => undefined));
});
afterEach(cleanup);

describe("GitHubPicker", () => {
  it("leaves the GitHub view without cloning, from either state", async () => {
    hasGithubToken.mockResolvedValue(false);
    const onClose = renderPicker();
    await userEvent.click(
      await screen.findByRole("button", { name: "Volver" }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    cleanup();

    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
    const onCloseSignedIn = renderPicker();
    await userEvent.click(
      await screen.findByRole("button", { name: "Volver" }),
    );
    expect(onCloseSignedIn).toHaveBeenCalledTimes(1);
    expect(cloneGithubRepository).not.toHaveBeenCalled();
  });

  it("asks for a token when none is stored", async () => {
    hasGithubToken.mockResolvedValue(false);
    renderPicker();

    expect(
      await screen.findByLabelText("Token de acceso personal"),
    ).toBeInstanceOf(HTMLElement);
  });

  it("uses a password field so the token is never shown on screen", async () => {
    hasGithubToken.mockResolvedValue(false);
    renderPicker();

    const input = await screen.findByLabelText("Token de acceso personal");
    expect(input.getAttribute("type")).toBe("password");
  });

  it("refuses to submit an empty token", async () => {
    hasGithubToken.mockResolvedValue(false);
    renderPicker();

    const submit = await screen.findByRole("button", { name: "Conectar" });
    expect(submit.hasAttribute("disabled")).toBe(true);
  });

  it("lists repositories once a token is stored", async () => {
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
    renderPicker();

    expect(await screen.findByText("dcardenasl/gitcanvas")).toBeInstanceOf(
      HTMLElement,
    );
    expect(screen.getByText("privado")).toBeInstanceOf(HTMLElement);
  });

  it("explains when the API result was capped at one thousand repositories", async () => {
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList([REPO], true));
    renderPicker();

    expect(
      await screen.findByText(/primeros 1000 repositorios/),
    ).toBeInstanceOf(HTMLElement);
  });

  it("clones the chosen repository and opens it", async () => {
    openTestProject({ path: "/cache/current", name: "current" });
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
    cloneGithubRepository.mockResolvedValue({
      path: "/cache/dcardenasl_gitcanvas",
      full_name: REPO.full_name,
    });
    openRepository.mockResolvedValue({
      path: "/cache/dcardenasl_gitcanvas",
      name: "gitcanvas",
    });
    const onClose = renderPicker();

    await userEvent.click(
      await screen.findByRole("button", { name: "Clonar" }),
    );

    await waitFor(() => {
      expect(cloneGithubRepository).toHaveBeenCalledWith(REPO.full_name);
    });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("reports a rejected token instead of failing silently", async () => {
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockRejectedValue(
      new Error("the GitHub token is invalid or lacks the required scopes"),
    );
    renderPicker();

    expect(await screen.findByRole("alert")).toBeInstanceOf(HTMLElement);
  });

  it("stops listening for progress when it goes away", async () => {
    const stop = vi.fn();
    onCloneProgress.mockImplementation(() => Promise.resolve(stop));
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList());

    const { unmount } = renderWithQueryClient(
      <GitHubPicker onClose={vi.fn()} />,
    );
    unmount();

    await waitFor(() => {
      expect(stop).toHaveBeenCalled();
    });
  });

  describe("signing in", () => {
    it("sends the token, then lists repositories", async () => {
      hasGithubToken.mockResolvedValueOnce(false);
      storeGithubToken.mockResolvedValue({ login: "david", name: null });
      listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
      renderPicker();

      await userEvent.type(
        await screen.findByLabelText("Token de acceso personal"),
        " ghp_secret ",
      );
      hasGithubToken.mockResolvedValue(true);
      await userEvent.click(screen.getByRole("button", { name: "Conectar" }));

      expect(storeGithubToken).toHaveBeenCalledWith("ghp_secret");
      expect(await screen.findByText("dcardenasl/gitcanvas")).toBeInstanceOf(
        HTMLElement,
      );
    });

    it("shows a keychain read error instead of treating it as signed out", async () => {
      hasGithubToken.mockRejectedValue(new Error("keychain is unavailable"));
      renderPicker();

      expect((await screen.findByRole("alert")).textContent).toContain(
        "keychain is unavailable",
      );
    });

    it("shows why a token was refused and keeps asking", async () => {
      hasGithubToken.mockResolvedValue(false);
      storeGithubToken.mockRejectedValue(new Error("the token is invalid"));
      renderPicker();

      await userEvent.type(
        await screen.findByLabelText("Token de acceso personal"),
        "nope",
      );
      await userEvent.click(screen.getByRole("button", { name: "Conectar" }));

      expect((await screen.findByRole("alert")).textContent).toContain(
        "the token is invalid",
      );
      expect(screen.getByLabelText("Token de acceso personal")).toBeInstanceOf(
        HTMLElement,
      );
    });
  });

  it("signs out through the keychain after confirming", async () => {
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList());
    forgetGithubToken.mockResolvedValue(null);
    renderPicker();

    await userEvent.click(
      await screen.findByRole("button", { name: "Desconectar" }),
    );
    expect(forgetGithubToken).not.toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole("button", { name: "Confirmar desconexión" }),
    );

    await waitFor(() => {
      expect(forgetGithubToken).toHaveBeenCalledTimes(1);
    });
  });

  it("marks repositories already open in workspace tabs", async () => {
    openTestProject({ path: "/work/gitcanvas", name: "gitcanvas" });
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
    renderPicker();

    expect(await screen.findByText("abierto")).toBeTruthy();
  });

  describe("cloning", () => {
    /** A clone that never finishes, so the progress line can be read. */
    async function startClone() {
      let emit: (payload: unknown) => void = () => undefined;
      onCloneProgress.mockImplementation((handler: unknown) => {
        emit = (payload) => {
          (handler as (event: { payload: unknown }) => void)({ payload });
        };
        return Promise.resolve(() => undefined);
      });
      hasGithubToken.mockResolvedValue(true);
      listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
      cloneGithubRepository.mockReturnValue(new Promise(() => undefined));
      renderPicker();
      await userEvent.click(
        await screen.findByRole("button", { name: "Clonar" }),
      );
      return (payload: unknown) => {
        act(() => {
          emit(payload);
        });
      };
    }

    it("shows a percentage once the total is known", async () => {
      const emit = await startClone();

      emit({
        full_name: REPO.full_name,
        received_objects: 50,
        total_objects: 200,
        received_bytes: String(3 * 1024 * 1024),
      });

      // Spanish separates the percent sign with a no-break space.
      expect((await screen.findByRole("status")).textContent).toMatch(
        /25\s%\s·\s3,0\sMB/,
      );
    });

    it("does not invent a percentage while the server is still counting", async () => {
      const emit = await startClone();

      emit({
        full_name: REPO.full_name,
        received_objects: 0,
        total_objects: 0,
        received_bytes: "1048576",
      });

      expect((await screen.findByRole("status")).textContent).toContain(
        "Preparando… 1,0 MB",
      );
    });

    it("reports a failed clone and lets the user try again", async () => {
      hasGithubToken.mockResolvedValue(true);
      listGithubRepositories.mockResolvedValue(repositoryList([REPO]));
      cloneGithubRepository.mockRejectedValue(new Error("network down"));
      renderPicker();

      await userEvent.click(
        await screen.findByRole("button", { name: "Clonar" }),
      );

      expect((await screen.findByRole("alert")).textContent).toContain(
        "network down",
      );
      expect(
        screen.getByRole("button", { name: "Clonar" }).hasAttribute("disabled"),
      ).toBe(false);
    });
  });

  it("shows checking status before token form and opens guided token link", async () => {
    let resolveToken: ((value: boolean) => void) | undefined;
    hasGithubToken.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveToken = resolve;
        }),
    );
    openExternalUrl.mockResolvedValue(null);
    renderPicker();

    expect(screen.getByRole("status").textContent).toContain(
      "Comprobando conexión con GitHub",
    );
    expect(screen.queryByLabelText("Token de acceso personal")).toBeNull();

    await act(async () => {
      resolveToken?.(false);
      await Promise.resolve();
    });

    await userEvent.click(
      await screen.findByRole("button", { name: "Crear token en GitHub ↗" }),
    );
    expect(openExternalUrl).toHaveBeenCalledWith(
      "https://github.com/settings/tokens/new?description=GitCanvas&scopes=repo",
    );
  });

  it("filters repositories by search, owner and visibility, and refreshes", async () => {
    const PUBLIC_ORG_REPO: GitHubRepository = {
      full_name: "cittvm/portal",
      private: false,
      default_branch: "main",
      description: "Public portal",
    };
    hasGithubToken.mockResolvedValue(true);
    listGithubRepositories.mockResolvedValue(
      repositoryList([REPO, PUBLIC_ORG_REPO]),
    );
    renderPicker();

    expect(await screen.findByText("dcardenasl/gitcanvas")).toBeTruthy();
    expect(screen.getByText("cittvm/portal")).toBeTruthy();

    await userEvent.type(
      screen.getByLabelText("Buscar repositorios"),
      "portal",
    );
    expect(screen.queryByText("dcardenasl/gitcanvas")).toBeNull();
    expect(screen.getByText("cittvm/portal")).toBeTruthy();

    await userEvent.selectOptions(
      screen.getByLabelText("Filtrar por visibilidad"),
      "private",
    );
    expect(
      screen.getByText("Ningún repositorio coincide con los filtros actuales."),
    ).toBeTruthy();

    await userEvent.click(
      screen.getByRole("button", { name: "Limpiar filtros" }),
    );
    expect(screen.getByText("dcardenasl/gitcanvas")).toBeTruthy();
    expect(screen.getByText("cittvm/portal")).toBeTruthy();

    await userEvent.selectOptions(
      screen.getByLabelText("Filtrar por propietario"),
      "cittvm",
    );
    expect(screen.queryByText("dcardenasl/gitcanvas")).toBeNull();
    expect(screen.getByText("cittvm/portal")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(listGithubRepositories).toHaveBeenCalledTimes(2);
  });
});
