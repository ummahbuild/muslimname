import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/lib/loadNameCatalogue", () => ({ loadNameCatalogue: mocks.load }));
import { useNavNameSearch } from "./useNavNameSearch";

const catalogue = {
  searchNames: (query: string) => Array.from({ length: 12 }, (_, i) => ({ slug: `${query}-${i}`, name: query, meaning: "Public fixture" })),
};
beforeEach(() => mocks.load.mockReset());
afterEach(cleanup);

describe("on-demand navigation name search", () => {
  it("does not import for an empty, whitespace or one-character query", () => {
    const { result, rerender } = renderHook(({ query }) => useNavNameSearch(query), { initialProps: { query: "" } });
    for (const query of [" ", "a"]) rerender({ query });
    expect(mocks.load).not.toHaveBeenCalled();
    expect(result.current).toEqual({ names: [], loading: false, unavailable: false });
  });

  it("trims eligible queries, preserves ordered results and limits navigation to eight", async () => {
    const searchNames = vi.fn(catalogue.searchNames);
    mocks.load.mockResolvedValue({ searchNames });
    const { result } = renderHook(() => useNavNameSearch("  light  "));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(searchNames).toHaveBeenCalledWith("light");
    expect(result.current.names.map(n => n.slug)).toEqual(catalogue.searchNames("light").slice(0, 8).map(n => n.slug));
  });

  it("hides old results and ignores a later response for an older query", async () => {
    let first!: (value: typeof catalogue) => void;
    let second!: (value: typeof catalogue) => void;
    mocks.load.mockReturnValueOnce(new Promise(resolve => { first = resolve; })).mockReturnValueOnce(new Promise(resolve => { second = resolve; }));
    const { result, rerender } = renderHook(({ query }) => useNavNameSearch(query), { initialProps: { query: "first" } });
    rerender({ query: "second" });
    expect(result.current.names).toEqual([]);
    await act(async () => second(catalogue));
    await act(async () => first(catalogue));
    expect(result.current.names[0].slug).toBe("second-0");
    rerender({ query: "short" });
    expect(result.current.names).toEqual([]);
    rerender({ query: "x" });
    expect(result.current.loading).toBe(false);
  });

  it("does not score a query after unmount", async () => {
    let finish!: (value: typeof catalogue) => void;
    const searchNames = vi.fn(catalogue.searchNames);
    mocks.load.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const { unmount } = renderHook(() => useNavNameSearch("light"));
    unmount();
    await act(async () => finish({ searchNames }));
    expect(searchNames).not.toHaveBeenCalled();
  });

  it("distinguishes failed coverage from a genuine empty result and allows a later query", async () => {
    mocks.load.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ searchNames: () => [] });
    const { result, rerender } = renderHook(({ query }) => useNavNameSearch(query), { initialProps: { query: "light" } });
    await waitFor(() => expect(result.current.unavailable).toBe(true));
    expect(result.current.loading).toBe(false);
    rerender({ query: "different" });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.unavailable).toBe(false);
    expect(result.current.names).toEqual([]);
  });
});
