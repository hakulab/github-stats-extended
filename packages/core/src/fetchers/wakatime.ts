import axios from "axios";

import { CustomError, MissingParamError } from "../common/error.js";

import type { WakaTimeData } from "./types.js";

/**
 * WakaTime data fetcher.
 *
 * @param props Fetcher props.
 * @param props.username WakaTime username.
 * @param props.api_domain Optional WakaTime API domain (defaults to `wakatime.com`).
 * @param props.range Optional stats range. Unsafe values use the default range.
 * @returns WakaTime data response.
 */
const fetchWakatimeStats = async ({
  username,
  api_domain,
  range,
}: {
  username: string | undefined;
  api_domain?: string | undefined;
  range?: string | undefined;
}): Promise<WakaTimeData> => {
  if (!username) {
    throw new MissingParamError(["username"]);
  }

  const rangePath =
    typeof range === "string" && /^[a-z0-9_-]+$/.test(range) ? `/${range}` : "";

  try {
    const { data } = await axios.get<{ data: WakaTimeData }>(
      `https://${
        api_domain ? api_domain.replace(/\/$/gi, "") : "wakatime.com"
      }/api/v1/users/${username}/stats${rangePath}?is_including_today=true`,
    );

    return data.data;
  } catch (err) {
    if (
      axios.isAxiosError(err) &&
      err.response &&
      (err.response.status < 200 || err.response.status > 299)
    ) {
      if (rangePath && err.response.status === 400) {
        throw new CustomError(
          "WakaTime rejected the stats request",
          "WAKATIME_INVALID_RANGE",
        );
      }

      throw new CustomError(
        `Could not resolve to a User with the login of '${username}'`,
        "WAKATIME_USER_NOT_FOUND",
      );
    }
    throw err;
  }
};

export { fetchWakatimeStats };
