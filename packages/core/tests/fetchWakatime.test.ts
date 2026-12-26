import nock from "nock";
import { describe, expect, it } from "vitest";

import { fetchWakatimeStats } from "../src/fetchers/wakatime.js";

import { wakaTimeData } from "./fixtures/wakatime.js";

describe("WakaTime fetcher", () => {
  it.each([
    { params: {}, path: "stats" },
    { params: { range: "last_30_days" }, path: "stats/last_30_days" },
    { params: { range: "7_days" }, path: "stats/7_days" },
    { params: { range: "2026-01" }, path: "stats/2026-01" },
    { params: { range: "../other" }, path: "stats" },
    { params: { range: "today?extra=1" }, path: "stats" },
  ])("should request $path for $params", async ({ params, path }) => {
    const username = "anuraghazra";
    nock("https://wakatime.com")
      .get(`/api/v1/users/${username}/${path}?is_including_today=true`)
      .reply(200, wakaTimeData);

    const stats = await fetchWakatimeStats({ username, ...params });

    expect(stats).toStrictEqual(wakaTimeData.data);
  });

  it("should report a rejected stats range", async () => {
    nock("https://wakatime.com")
      .get("/api/v1/users/user/stats/last_year?is_including_today=true")
      .reply(400);

    await expect(
      fetchWakatimeStats({ username: "user", range: "last_year" }),
    ).rejects.toMatchObject({
      type: "WAKATIME_INVALID_RANGE",
      secondaryMessage:
        "Omit range or match the public stats range on your WakaTime profile",
    });
  });

  it("should throw error if username param missing", async () => {
    nock("https://wakatime.com")
      .get(/^\/api\//)
      .reply(404, wakaTimeData);

    // @ts-expect-error testing invalid input
    await expect(fetchWakatimeStats("noone")).rejects.toThrow(
      'Missing params "username" make sure you pass the parameters in URL',
    );
  });

  it("should throw error if username is not found", async () => {
    nock("https://wakatime.com")
      .get(/^\/api\//)
      .reply(404, wakaTimeData);

    await expect(fetchWakatimeStats({ username: "noone" })).rejects.toThrow(
      "Could not resolve to a User with the login of 'noone'",
    );
  });
});
