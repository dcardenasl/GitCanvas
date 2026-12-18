// @vitest-environment jsdom
import { QueryClient } from "@tanstack/react-query";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { queryKeys } from "../../state/queryKeys";
import { renderWithQueryClient } from "../../test/test-utils";

const mocks = vi.hoisted(() => ({
  forgetGithubToken: vi.fn(),
  forgetGitlabToken: vi.fn(),
  hasGithubToken: vi.fn(),
  hasGitlabToken: vi.fn(),
  openExternalUrl: vi.fn(),
  storeGithubToken: vi.fn(),
  storeGitlabToken: vi.fn(),
}));

vi.mock("../../lib/ipc", () => mocks);

import { AccountsControl } from "./AccountsControl";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.hasGithubToken.mockResolvedValue(true);
  mocks.hasGitlabToken.mockResolvedValue(false);
  mocks.storeGithubToken.mockResolvedValue({ login: "unused", name: null });
  mocks.storeGitlabToken.mockResolvedValue(null);
  mocks.forgetGithubToken.mockResolvedValue(null);
  mocks.forgetGitlabToken.mockResolvedValue(null);
  mocks.openExternalUrl.mockResolvedValue(null);
});

afterEach(cleanup);

it("shows saved state cleanly, opens token creation link and stores secrets without exposing them", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");

  renderWithQueryClient(<AccountsControl />, client);
  expect(await screen.findByText("Credencial guardada")).toBeInstanceOf(
    HTMLElement,
  );
  expect(screen.getByText("No hay credencial guardada")).toBeInstanceOf(
    HTMLElement,
  );
  expect(
    screen.queryByLabelText("Token de acceso personal de GitHub"),
  ).toBeNull();

  await userEvent.click(
    screen.getByRole("button", { name: "Crear token en GitLab ↗" }),
  );
  expect(mocks.openExternalUrl).toHaveBeenCalledWith(
    "https://gitlab.com/-/user_settings/personal_access_tokens?name=GitCanvas&scopes=read_api",
  );

  await userEvent.type(
    screen.getByLabelText("Token de acceso personal de GitLab"),
    "gl-secret",
  );
  await userEvent.click(screen.getByRole("button", { name: "Guardar token" }));

  expect(mocks.storeGitlabToken).toHaveBeenCalledWith("gl-secret");
  expect(await screen.findAllByText("Credencial guardada")).toHaveLength(2);
  expect(screen.queryByDisplayValue("gl-secret")).toBeNull();
  expect(mocks.storeGithubToken).not.toHaveBeenCalled();
  expect(invalidateSpy).toHaveBeenCalledWith({
    queryKey: queryKeys.github(),
  });
});

it("allows changing an existing token and opens GitHub token page", async () => {
  renderWithQueryClient(<AccountsControl />);
  await screen.findByText("Credencial guardada");

  await userEvent.click(screen.getByRole("button", { name: "Cambiar" }));
  await userEvent.click(
    screen.getByRole("button", { name: "Crear token en GitHub ↗" }),
  );
  expect(mocks.openExternalUrl).toHaveBeenCalledWith(
    "https://github.com/settings/tokens/new?description=GitCanvas&scopes=repo",
  );
});

it("forgets only the selected provider credential", async () => {
  renderWithQueryClient(<AccountsControl />);
  await screen.findByText("Credencial guardada");
  await userEvent.click(screen.getByRole("button", { name: "Olvidar" }));
  expect(mocks.forgetGithubToken).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

  expect(mocks.forgetGithubToken).toHaveBeenCalledTimes(1);
  expect(mocks.forgetGitlabToken).not.toHaveBeenCalled();
});

it("forgets GitLab independently while keeping a saved GitHub credential", async () => {
  mocks.hasGithubToken.mockResolvedValue(true);
  mocks.hasGitlabToken.mockResolvedValueOnce(true).mockResolvedValue(false);
  renderWithQueryClient(<AccountsControl />);
  await screen.findAllByText("Credencial guardada");

  const forgetButtons = screen.getAllByRole("button", { name: "Olvidar" });
  const gitlabForgetButton = forgetButtons.at(1);
  if (gitlabForgetButton === undefined)
    throw new Error("GitLab forget button missing");
  await userEvent.click(gitlabForgetButton);
  await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

  expect(mocks.forgetGitlabToken).toHaveBeenCalledTimes(1);
  expect(mocks.forgetGithubToken).not.toHaveBeenCalled();
  expect(await screen.findAllByText("Credencial guardada")).toHaveLength(1);
  expect(screen.getByText("No hay credencial guardada")).toBeInstanceOf(
    HTMLElement,
  );
});
