// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveStashDialog } from "./SaveStashDialog";

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});
afterEach(cleanup);

describe("SaveStashDialog", () => {
  it("starts filled with new files included, and Enter saves", async () => {
    const onSave = vi.fn();
    render(
      <SaveStashDialog
        defaultMessage="feature"
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText<HTMLInputElement>("Mensaje").value).toBe(
      "feature",
    );
    expect(
      screen.getByLabelText<HTMLInputElement>("Incluir archivos nuevos")
        .checked,
    ).toBe(true);
    await userEvent.setup().type(screen.getByLabelText("Mensaje"), "{Enter}");
    expect(onSave).toHaveBeenCalledWith("feature", true);
  });

  it("cancels with Escape without saving", () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(
      <SaveStashDialog
        defaultMessage="x"
        onSave={onSave}
        onCancel={onCancel}
      />,
    );
    screen
      .getByRole("dialog")
      .dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("does not save again while busy", async () => {
    const onSave = vi.fn();
    render(
      <SaveStashDialog
        defaultMessage="x"
        busy
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    await userEvent.setup().type(screen.getByLabelText("Mensaje"), "{Enter}");
    expect(onSave).not.toHaveBeenCalled();
  });
});
