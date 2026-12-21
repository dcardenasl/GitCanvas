// @vitest-environment jsdom
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";

import type {
  ConfirmedPushOutcome,
  PullOutcome,
  PushPlan,
} from "../../bindings";
import { changeLanguage } from "../../i18n";
import { createIpcMocks, renderWithQueryClient } from "../../test/test-utils";

const mockIpc = createIpcMocks([
  "checkoutBranch",
  "pullFastForward",
  "pushCurrentBranch",
  "pushFirst",
] as const);
const { checkoutBranch, pullFastForward, pushCurrentBranch, pushFirst } =
  mockIpc;

vi.mock("../../lib/ipc", () => mockIpc);

const { Actions } = await import("./Actions");
const { useGitActions } = await import("../../state/gitActions");
const { openTestProject, resetWorkspace } =
  await import("../../test/workspace");

const OTHER = { path: "/tmp/another-repo", name: "another-repo" };
const PLAN: PushPlan = {
  root: "/tmp/repo",
  mode: { kind: "Tracked" },
  branch: "dev",
  tip: "a".repeat(40),
  remote: "origin",
  target_ref: "refs/heads/dev",
  push_url: "https://example.com/r.git",
};

/** Wires the actions the way the shell does, plus a control that switches branch. */
function Harness({ path = "/tmp/repo" }: { readonly path?: string }) {
  const [plan, setPlan] = useState(PLAN);
  const actions = useGitActions(path);
  return (
    <>
      <Actions actions={actions} currentBranch="dev" pushPlan={plan} />
      <button
        type="button"
        onClick={() => {
          setPlan({ ...PLAN, tip: "b".repeat(40) });
        }}
      >
        change plan
      </button>
      <button
        type="button"
        onClick={() => {
          actions.checkout("side");
        }}
      >
        switch
      </button>
    </>
  );
}

function renderActions() {
  return renderWithQueryClient(<Harness />);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetWorkspace();
  openTestProject();
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
});
afterEach(async () => {
  cleanup();
  await changeLanguage("es");
});

describe("Actions", () => {
  it("re-composes a notice already on screen when the language changes", async () => {
    pullFastForward.mockResolvedValue({
      kind: "UpToDate",
    } satisfies PullOutcome);
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(await screen.findByText("Ya está al día.")).toBeInstanceOf(
      HTMLElement,
    );

    await act(async () => {
      await changeLanguage("en");
    });

    expect(screen.getByText("Already up to date.")).toBeInstanceOf(HTMLElement);
    expect(screen.getByRole("button", { name: "Pull changes" })).toBeInstanceOf(
      HTMLElement,
    );
  });

  it("pluralizes the commits a pull advanced in each language", async () => {
    pullFastForward.mockResolvedValue({
      kind: "FastForwarded",
      commits: 1,
      to: "abc123",
    } satisfies PullOutcome);
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(await screen.findByText("Avanzó 1 commit.")).toBeInstanceOf(
      HTMLElement,
    );

    await act(async () => {
      await changeLanguage("en");
    });
    expect(screen.getByText("Advanced 1 commit.")).toBeInstanceOf(HTMLElement);
  });

  it("never pushes without an explicit confirmation", async () => {
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cambios" }),
    );

    expect(pushCurrentBranch).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Enviar cambios", hidden: true }),
    ).toBeInstanceOf(HTMLElement);
  });

  it("pushes once the confirmation is accepted", async () => {
    pushCurrentBranch.mockResolvedValue({
      Pushed: { branch: "dev", remote: "origin" },
    } satisfies ConfirmedPushOutcome);
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cambios" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar", hidden: true }),
    );

    await waitFor(() => {
      expect(pushCurrentBranch).toHaveBeenCalledWith("/tmp/repo", PLAN);
    });
  });

  it("sends the plan captured when confirmation opened even after refreshed props", async () => {
    pushCurrentBranch.mockResolvedValue({
      Pushed: { branch: "dev", remote: "origin" },
    });
    renderActions();
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cambios" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "change plan" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar", hidden: true }),
    );
    await waitFor(() => {
      expect(pushCurrentBranch).toHaveBeenCalledWith("/tmp/repo", PLAN);
    });
  });

  it("does not dispatch a confirmation after its repository loses the active tab", async () => {
    renderActions();
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cambios" }),
    );
    openTestProject(OTHER);
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar", hidden: true }),
    );
    expect(pushCurrentBranch).not.toHaveBeenCalled();
    expect(pushFirst).not.toHaveBeenCalled();
  });

  it("dispatches a captured first-push plan only to pushFirst", async () => {
    const firstPlan = { ...PLAN, mode: { kind: "First" as const } };
    function FirstHarness() {
      const actions = useGitActions("/tmp/repo");
      return (
        <Actions actions={actions} currentBranch="dev" pushPlan={firstPlan} />
      );
    }
    pushFirst.mockResolvedValue({
      Pushed: { branch: "dev", remote: "origin" },
    });
    renderWithQueryClient(<FirstHarness />);
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cambios" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar", hidden: true }),
    );
    await waitFor(() => {
      expect(pushFirst).toHaveBeenCalledWith("/tmp/repo", firstPlan);
    });
    expect(pushFirst).toHaveBeenCalledTimes(1);
    expect(pushCurrentBranch).not.toHaveBeenCalled();
  });

  it("explains a rejected push instead of retrying with force", async () => {
    pushCurrentBranch.mockResolvedValue({
      RejectedNonFastForward: { branch: "dev" },
    } satisfies ConfirmedPushOutcome);
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cambios" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar", hidden: true }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Tráelos con «Traer cambios»");
    expect(pushCurrentBranch).toHaveBeenCalledTimes(1);
  });

  it("reports a diverged pull without resolving it", async () => {
    pullFastForward.mockResolvedValue({
      kind: "DivergedRequiresMerge",
      local: "dev",
      remote: "origin/dev",
    });
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("divergieron");
  });

  it("says when a pull had nothing to bring", async () => {
    pullFastForward.mockResolvedValue({ kind: "UpToDate" });
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );

    expect(await screen.findByRole("status")).toBeInstanceOf(HTMLElement);
  });

  it("uses singular and plural wording for pull results", async () => {
    renderActions();
    pullFastForward.mockResolvedValue({
      kind: "FastForwarded",
      commits: 1,
      to: "b3f1d1a",
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(await screen.findByText("Avanzó 1 commit.")).toBeInstanceOf(
      HTMLElement,
    );

    await userEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    pullFastForward.mockResolvedValue({
      kind: "FastForwarded",
      commits: 2,
      to: "b3f1d1a",
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(await screen.findByText("Avanzó 2 commits.")).toBeInstanceOf(
      HTMLElement,
    );
  });

  it("keeps each project's notice with that project", async () => {
    const { rerender } = renderActions();
    pullFastForward.mockResolvedValue({ kind: "UpToDate" });

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(await screen.findByText("Ya está al día.")).toBeInstanceOf(
      HTMLElement,
    );
    openTestProject(OTHER);
    rerender(<Harness path={OTHER.path} />);
    expect(screen.queryByText("Ya está al día.")).toBeNull();
    rerender(<Harness />);
    expect(screen.getByText("Ya está al día.")).toBeInstanceOf(HTMLElement);
  });

  it("reports a late result to the project that started it, not the one on screen", async () => {
    let finishPull: (outcome: PullOutcome) => void = () => undefined;
    const { rerender } = renderActions();
    pullFastForward.mockReturnValue(
      new Promise((resolve) => {
        finishPull = resolve;
      }),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    openTestProject(OTHER);
    rerender(<Harness path={OTHER.path} />);
    // The other project is not held up by a pull it did not start.
    expect(
      screen
        .getByRole("button", { name: "Traer cambios" })
        .hasAttribute("disabled"),
    ).toBe(false);
    await act(async () => {
      finishPull({ kind: "UpToDate" });
      await Promise.resolve();
    });
    expect(screen.queryByText("Ya está al día.")).toBeNull();

    rerender(<Harness />);
    expect(screen.getByText("Ya está al día.")).toBeInstanceOf(HTMLElement);
  });

  it("keeps the buttons disabled while the project is being verified", async () => {
    const { useWorkspace } = await import("../../state/workspace");
    renderActions();
    const pull = () =>
      screen.getByRole<HTMLButtonElement>("button", {
        name: "Traer cambios",
      });
    expect(pull().disabled).toBe(false);

    act(() => {
      useWorkspace
        .getState()
        .setVerification("/tmp/repo", { status: "verifying" });
    });
    expect(pull().disabled).toBe(true);

    act(() => {
      useWorkspace
        .getState()
        .setVerification("/tmp/repo", { status: "verified" });
    });
    expect(pull().disabled).toBe(false);
  });

  it("does not start a second action in a project while one is running", async () => {
    pullFastForward.mockReturnValue(new Promise(() => undefined));
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "switch" }));

    expect(pullFastForward).toHaveBeenCalledTimes(1);
    expect(checkoutBranch).not.toHaveBeenCalled();
  });

  it("clears the running mark when an action fails, so the project is not left stuck", async () => {
    pullFastForward.mockRejectedValueOnce(new Error("network down"));
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(await screen.findByRole("alert")).toBeInstanceOf(HTMLElement);

    pullFastForward.mockResolvedValue({ kind: "UpToDate" });
    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    expect(pullFastForward).toHaveBeenCalledTimes(2);
  });

  it("refreshes only live queries for the repository changed by pull", async () => {
    const { client } = renderActions();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    pullFastForward.mockResolvedValue({
      kind: "FastForwarded",
      commits: 1,
      to: "b3f1d1a",
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalled();
    });
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual(
      [
        ["history", "/tmp/repo"],
        ["refs", "/tmp/repo"],
        ["repository-worktrees", "/tmp/repo"],
        ["remote-setup", "/tmp/repo"],
        ["worktree", "/tmp/repo"],
        ["worktree-file-diff", "/tmp/repo"],
        ["worktree-fingerprint", "/tmp/repo"],
        ["stash-list", "/tmp/repo"],
        ["stash-anchors", "/tmp/repo"],
        ["stash-fingerprint", "/tmp/repo"],
      ],
    );
  });

  it("reports a missing upstream as a state, not a crash", async () => {
    pullFastForward.mockResolvedValue({ kind: "NoUpstream" });
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("rama de seguimiento remoto");
  });

  it("switches branch without force first", async () => {
    checkoutBranch.mockResolvedValue({ kind: "Switched", branch: "side" });
    renderActions();

    await userEvent.click(screen.getByRole("button", { name: "switch" }));

    await waitFor(() => {
      expect(checkoutBranch).toHaveBeenCalledWith("/tmp/repo", "side", false);
    });
    expect((await screen.findByRole("status")).textContent).toContain("side");
  });

  it("asks before discarding work, and only then forces the checkout", async () => {
    checkoutBranch.mockResolvedValueOnce({
      kind: "Blocked",
      conflicts: [{ path: "a.txt", staged: false }],
    });
    renderActions();

    await userEvent.click(screen.getByRole("button", { name: "switch" }));
    expect(await screen.findByText("Hay cambios sin guardar")).toBeInstanceOf(
      HTMLElement,
    );
    expect(screen.getByText("a.txt")).toBeInstanceOf(HTMLElement);
    expect(checkoutBranch).toHaveBeenCalledTimes(1);

    checkoutBranch.mockResolvedValueOnce({ kind: "Switched", branch: "side" });
    await userEvent.click(
      screen.getByRole("button", { name: "Descartar y cambiar", hidden: true }),
    );

    await waitFor(() => {
      expect(checkoutBranch).toHaveBeenLastCalledWith(
        "/tmp/repo",
        "side",
        true,
      );
    });
  });

  it("does not start a checkout while another action is running", async () => {
    pullFastForward.mockReturnValue(new Promise(() => undefined));
    renderActions();

    await userEvent.click(
      screen.getByRole("button", { name: "Traer cambios" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "switch" }));

    expect(checkoutBranch).not.toHaveBeenCalled();
  });
});

it("rejects an imperative checkout callback while its project is unverified", async () => {
  const { useWorkspace } = await import("../../state/workspace");
  useWorkspace
    .getState()
    .setVerification("/tmp/repo", { status: "unverified" });
  renderActions();
  await userEvent.click(screen.getByRole("button", { name: "switch" }));
  expect(checkoutBranch).not.toHaveBeenCalled();
});
