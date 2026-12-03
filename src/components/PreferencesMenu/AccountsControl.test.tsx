// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  forgetGithubToken: vi.fn(),
  forgetGitlabToken: vi.fn(),
  hasGithubToken: vi.fn(),
  hasGitlabToken: vi.fn(),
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
});

afterEach(cleanup);

it("shows separate provider status and stores tokens without exposing them", async () => {
  render(<AccountsControl />);
  expect(await screen.findByText("Credencial guardada")).toBeInstanceOf(
    HTMLElement,
  );
  expect(screen.getByText("No hay credencial guardada")).toBeInstanceOf(
    HTMLElement,
  );

  await userEvent.type(
    screen.getByLabelText("Token de acceso personal de GitLab"),
    "gl-secret",
  );
  const saveButtons = screen.getAllByRole("button", { name: "Guardar token" });
  const gitlabSaveButton = saveButtons.at(1);
  if (gitlabSaveButton === undefined)
    throw new Error("GitLab save button missing");
  await userEvent.click(gitlabSaveButton);

  expect(mocks.storeGitlabToken).toHaveBeenCalledWith("gl-secret");
  expect(await screen.findAllByText("Credencial guardada")).toHaveLength(2);
  expect(screen.queryByDisplayValue("gl-secret")).toBeNull();
  expect(mocks.storeGithubToken).not.toHaveBeenCalled();
});

it("forgets only the selected provider credential", async () => {
  render(<AccountsControl />);
  await screen.findByText("Credencial guardada");
  await userEvent.click(screen.getByRole("button", { name: "Olvidar" }));

  expect(mocks.forgetGithubToken).toHaveBeenCalledTimes(1);
  expect(mocks.forgetGitlabToken).not.toHaveBeenCalled();
});

it("forgets GitLab independently while keeping a saved GitHub credential", async () => {
  mocks.hasGithubToken.mockResolvedValue(true);
  mocks.hasGitlabToken.mockResolvedValueOnce(true).mockResolvedValue(false);
  render(<AccountsControl />);
  await screen.findAllByText("Credencial guardada");

  const forgetButtons = screen.getAllByRole("button", { name: "Olvidar" });
  const gitlabForgetButton = forgetButtons.at(1);
  if (gitlabForgetButton === undefined)
    throw new Error("GitLab forget button missing");
  await userEvent.click(gitlabForgetButton);

  expect(mocks.forgetGitlabToken).toHaveBeenCalledTimes(1);
  expect(mocks.forgetGithubToken).not.toHaveBeenCalled();
  expect(await screen.findAllByText("Credencial guardada")).toHaveLength(1);
  expect(screen.getByText("No hay credencial guardada")).toBeInstanceOf(
    HTMLElement,
  );
});
