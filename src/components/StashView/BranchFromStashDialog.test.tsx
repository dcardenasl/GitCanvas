// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BranchOffer } from "../../state/stashWrites";
import { BranchFromStashDialog } from "./BranchFromStashDialog";

const offer = (reason: BranchOffer["reason"]): BranchOffer => ({
  target: { index: 0, id: "a".repeat(40), message: "m" },
  origin: "Apply",
  reason,
  paths: [],
});

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});
afterEach(cleanup);

describe("BranchFromStashDialog", () => {
  it("says local changes will be saved when they caused the refusal", () => {
    render(
      <BranchFromStashDialog
        offer={offer("UntrackedCollision")}
        onCreate={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("note").textContent).toContain(
      "Antes se guardarán tus cambios locales",
    );
  });

  it("says they may be saved for other refusals", () => {
    render(
      <BranchFromStashDialog
        offer={offer("IndexNotRestorable")}
        onCreate={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("note").textContent).toContain("Si tienes cambios");
  });

  it("creates with the trimmed name on Enter and refuses an empty one", async () => {
    const onCreate = vi.fn();
    const user = userEvent.setup();
    render(
      <BranchFromStashDialog
        offer={offer("LocalChanges")}
        onCreate={onCreate}
        onCancel={vi.fn()}
      />,
    );
    await user.keyboard("{Enter}");
    expect(onCreate).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Nombre de la rama"), " fix {Enter}");
    expect(onCreate).toHaveBeenCalledWith("fix");
  });
});
