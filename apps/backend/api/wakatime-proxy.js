import {
  fetchWakatimeStats,
  logger,
} from "@stats-organization/github-readme-stats-core";

/**
 * @param {any} req The request.
 * @param {any} res The response.
 */
export default async (req, res) => {
  const { username, range } = req.query;
  res.setHeader("Content-Type", "application/json");
  try {
    const stats = await fetchWakatimeStats({ username, range });
    res.send(stats);
  } catch (err) {
    if (err.type === "WAKATIME_INVALID_RANGE") {
      res.statusCode = 400;
      res.send({
        message: err.message,
        secondaryMessage: err.secondaryMessage,
      });
      return;
    }

    logger.error(err);
    res.send("Something went wrong: " + err.message);
  }
};
