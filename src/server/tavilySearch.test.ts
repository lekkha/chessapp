// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { createSource, createTavilySearch } from "./tavilySearch";

afterEach(() => void vi.unstubAllGlobals());
const never = new AbortController().signal;

it.each([
  ["Sat, 31 Dec 2022 23:59:00 GMT", "2022-12-31", true],
  ["Sun, 01 Jan 2023 00:00:00 GMT", "2023-01-01", false],
  ["2026-02-01", "2026-02-01", false],
  ["last week", null, true],
  [null, null, true],
])("reads the date %j as %j", (date, publishedOn, mayBeOutOfDate) => {
  expect(createSource("A", "https://example.org", date)).toMatchObject({
    publishedOn,
    mayBeOutOfDate,
  });
});

it("sends only the topic, and keeps only web pages with text", async () => {
  const page = { title: "A", url: "https://example.org/a", content: "Text", published_date: null };
  const fetchMock = vi.fn<typeof fetch>(async () =>
    Response.json({
      results: [
        page,
        { ...page, url: "javascript:alert(1)" },
        { ...page, content: " " },
        { ...page, title: "", content: "long ".repeat(1_000) },
      ],
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const pages = await createTavilySearch("secret-key").findPages("chess history", never);
  expect(pages.map(({ source }) => source.title)).toEqual(["A", "https://example.org/a"]);
  expect(pages[1]!.content.length).toBe(1_500);

  const [url, options] = fetchMock.mock.calls[0]!;
  expect(String(url)).not.toContain("secret-key");
  expect(JSON.parse(String(options?.body))).toMatchObject({
    query: "chess history",
    search_depth: "basic",
  });
});

it("fails when the monthly limit is reached", async () => {
  vi.stubGlobal("fetch", async () => new Response("", { status: 432 }));
  await expect(createTavilySearch("key").findPages("chess", never)).rejects.toThrow("432");
});
