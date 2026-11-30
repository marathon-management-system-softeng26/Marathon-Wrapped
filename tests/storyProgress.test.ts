// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import StoryProgress from "@/app/components/StoryProgress";

describe("story progress", () => {
  it("advances when the active bar finishes and holds while paused", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const container = document.createElement("div"); const root = createRoot(container);
    const onComplete = vi.fn();
    const render = (running: boolean) => act(async () => root.render(React.createElement(StoryProgress,
      { current: 1, count: 3, labels: ["A", "B", "C"], onSelect: () => {}, running, onComplete })));
    await render(false);
    const bar = container.querySelectorAll("span")[1];
    expect(bar.className).toBe("running paused");
    await render(true);
    expect(container.querySelectorAll("span")[1].className).toBe("running");
    await act(async () => container.querySelectorAll("span")[1].dispatchEvent(new Event("animationend", { bubbles: true })));
    expect(onComplete).toHaveBeenCalledTimes(1);
    await act(async () => root.render(React.createElement(StoryProgress,
      { current: 2, count: 3, labels: ["A", "B", "C"], onSelect: () => {}, running: true, onComplete })));
    expect(container.querySelector(".running")).toBeNull();
    await act(async () => root.unmount()); vi.unstubAllGlobals();
  });
});
