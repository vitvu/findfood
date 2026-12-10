import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/photo/route";

const NAME = "places/ChIJabc123/photos/Aaw_Fc-xyz";
const get = (qs: string) => GET(new NextRequest(`http://x/api/photo?${qs}`));
const fetchMock = vi.fn();

beforeEach(() => { vi.stubGlobal("fetch", fetchMock); vi.stubEnv("GOOGLE_PLACES_API_KEY", "k"); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); fetchMock.mockReset(); });

describe("GET /api/photo", () => {
  it("redirect tới photoUri, không lộ key", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ photoUri: "https://lh3.googleusercontent.com/p" })));
    const res = await get(`name=${encodeURIComponent(NAME)}&w=800`);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://lh3.googleusercontent.com/p");
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain(`/v1/${NAME}/media?`);
    expect(url).toContain("maxWidthPx=800");
    expect(url).toContain("skipHttpRedirect=true");
  });
  it.each(["", "name=../../etc", "name=places/a/photos/b/../../x", "name=https://evil.com"])(
    "400 với name không hợp lệ: %s",
    async (qs) => {
      expect((await get(qs)).status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
  it("giới hạn chiều rộng 1..1600, mặc định 400", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ photoUri: "https://x/p" })));
    await get(`name=${NAME}&w=99999`);
    expect(String(fetchMock.mock.calls[0][0])).toContain("maxWidthPx=1600");
    await get(`name=${NAME}&w=abc`);
    expect(String(fetchMock.mock.calls[1][0])).toContain("maxWidthPx=400");
  });
  it("502 khi Google lỗi", async () => {
    fetchMock.mockResolvedValue(new Response("nope", { status: 403 }));
    expect((await get(`name=${NAME}`)).status).toBe(502);
  });
});
