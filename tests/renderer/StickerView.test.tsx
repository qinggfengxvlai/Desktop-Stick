import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StickerView } from "../../src/renderer/features/sticker/StickerView";

describe("StickerView", () => {
  it("renders page rows and page count", () => {
    render(
      <StickerView
        page={{
          configId: "schedule",
          title: "排班表",
          rows: [
            {
              rowIndex: 2,
              date: "2026-06-01",
              values: { 事项: "晨会", 负责人: "小李" }
            }
          ]
        }}
        pageIndex={0}
        pageCount={2}
        error={null}
        loading={false}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    expect(screen.getByText("排班表")).toBeTruthy();
    expect(screen.getByText("1 / 2")).toBeTruthy();
    expect(screen.getByText("晨会")).toBeTruthy();
    expect(screen.getByText("小李")).toBeTruthy();
  });

  it("calls navigation handlers", () => {
    const previous = vi.fn();
    const next = vi.fn();
    render(
      <StickerView
        page={null}
        pageIndex={0}
        pageCount={0}
        error={null}
        loading={false}
        onPrevious={previous}
        onNext={next}
        onOpenSettings={vi.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText("上一页"));
    fireEvent.click(screen.getByLabelText("下一页"));

    expect(previous).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
