import axios from "axios";

import { HOST } from "./constants";

// The proxy always uses wakatime.com, so ignore the caller's API domain.
const fetchWakatimeStats = async ({
  username,
  api_domain: _,
  range,
}: {
  username: string;
  api_domain?: string;
  range?: string;
}): Promise<unknown> => {
  if (!username) {
    throw new Error("missing parameter: username");
  }

  const params = new URLSearchParams({ username });
  if (range) {
    params.set("range", range);
  }

  try {
    const res = await axios.get<unknown>(
      `https://${HOST}/api/wakatime-proxy?${params}`,
    );

    return res.data;
  } catch (err) {
    if (
      axios.isAxiosError<{
        message?: unknown;
        secondaryMessage?: unknown;
      } | null>(err) &&
      err.response?.status === 400
    ) {
      const { message, secondaryMessage } = err.response.data ?? {};
      if (typeof message === "string" && typeof secondaryMessage === "string") {
        throw Object.assign(new Error(message), { secondaryMessage });
      }
    }
    throw err;
  }
};

export { fetchWakatimeStats };
export default fetchWakatimeStats;
