import { afterEach, describe, expect, it, vi } from "vitest";
import { FathomError, fathomWithKey, getTranscript, listRecentMeetings } from "./fathom";

const json = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init);
const meeting = (id: number, start: string) => ({ recording_id: id, recording_start_time: start, created_at: start });

afterEach(() => vi.unstubAllGlobals());

describe("fathomWithKey", () => {
  it("manda la chiave nell'header e non la mette nell'errore", async () => {
    const fetchMock = vi.fn(async () => json({}, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    const error = (await fathomWithKey("chiave-segreta")("/meetings").catch((e) => e)) as FathomError;
    expect(fetchMock.mock.calls[0]).toMatchObject([
      "https://api.fathom.ai/external/v1/meetings",
      { headers: { "X-Api-Key": "chiave-segreta" } },
    ]);
    expect(error).toBeInstanceOf(FathomError);
    expect(error.invalidKey).toBe(true);
    expect(error.message).not.toContain("chiave-segreta");
  });
  it("legge Retry-After da un 429", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({}, { status: 429, headers: { "Retry-After": "12" } })));
    const error = await fathomWithKey("k")("/meetings").catch((e) => e);
    expect(error).toMatchObject({ status: 429, retryAfter: 12, invalidKey: false });
  });
});

describe("listRecentMeetings", () => {
  it("segue il cursore, ordina dalla più recente e si ferma al tetto di pagine", async () => {
    const pages = [
      { items: [meeting(1, "2026-11-01T09:00:00Z")], next_cursor: "a" },
      { items: [meeting(2, "2026-11-20T09:00:00Z")], next_cursor: "b" },
      { items: [meeting(3, "2026-11-10T09:00:00Z")], next_cursor: null },
    ];
    const fetchMock = vi.fn(async (...call: [string]) => json(pages[fetchMock.mock.calls.length - 1] ?? { items: [], next_cursor: null, call }));
    vi.stubGlobal("fetch", fetchMock);

    const all = await listRecentMeetings(fathomWithKey("k"));
    expect(all.meetings.map((m) => m.recording_id)).toEqual([2, 3, 1]);
    expect(all.truncated).toBe(false);
    expect(fetchMock.mock.calls[0][0]).toContain("created_after=");
    expect(fetchMock.mock.calls[1][0]).toContain("cursor=a");

    fetchMock.mockClear();
    const capped = await listRecentMeetings(fathomWithKey("k"), { maxPages: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(capped.truncated).toBe(true);
  });
});

describe("getTranscript", () => {
  const line = { speaker: { display_name: "Mario" }, text: "Ciao", timestamp: "00:00:01" };
  it("restituisce le righe, o null se la trascrizione non c'è", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ transcript: [line] })));
    expect(await getTranscript(fathomWithKey("k"), 7)).toEqual([line]);
    vi.stubGlobal("fetch", vi.fn(async () => json({ transcript: [] })));
    expect(await getTranscript(fathomWithKey("k"), 7)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => json({}, { status: 404 })));
    expect(await getTranscript(fathomWithKey("k"), 7)).toBeNull();
  });
  it("lascia passare gli altri errori", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({}, { status: 500 })));
    await expect(getTranscript(fathomWithKey("k"), 7)).rejects.toBeInstanceOf(FathomError);
  });
});
