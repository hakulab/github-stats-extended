import { renderTopLanguages } from "../cards/top-languages.js";
import type { ColorParams } from "../common/color.js";
import { findInvalidColorParam, pickColorParams } from "../common/color.js";
import {
  MissingParamError,
  describeError,
  retrieveSecondaryMessage,
} from "../common/error.js";
import {
  parseArray,
  parseBoolean,
  parseBorderRadius,
  parseEnum,
  parseInteger,
} from "../common/ops.js";
import { renderError } from "../common/render.js";
import { fetchTopLanguages } from "../fetchers/top-languages.js";
import { isLocaleAvailable } from "../translations.js";

import type { ApiResult } from "./api-result.js";

/** Query params the top-langs endpoint accepts, on top of the shared color params. */
interface TopLangsApiQuery extends ColorParams {
  username?: string;
  hide?: string;
  hide_title?: string;
  hide_border?: string;
  card_width?: string;
  layout?: string;
  langs_count?: string;
  exclude_repo?: string;
  size_weight?: string;
  count_weight?: string;
  custom_title?: string;
  locale?: string;
  border_radius?: string;
  role?: string;
  disable_animations?: string;
  hide_progress?: string;
  hide_values?: string;
  stats_format?: string;
  repo_owners?: string;
  "repo-owners"?: string;
}

/** Characters a username or owner may contain. */
const SAFE_PATTERN = /^[-\w/.,]+$/;

/** Accepted `layout` values. */
const LAYOUTS = [
  "compact",
  "normal",
  "donut",
  "donut-vertical",
  "pie",
] as const;

/** Accepted `stats_format` values. */
const STATS_FORMATS = ["bytes", "percentages"] as const;

/**
 * Render the top languages card for a set of query params.
 *
 * @param query Raw query params.
 * @param query.username GitHub username.
 * @param query.hide Comma-separated languages to hide.
 * @param query.hide_title Whether to hide the title.
 * @param query.hide_border Whether to hide the card border.
 * @param query.card_width Card width.
 * @param query.layout Card layout.
 * @param query.langs_count Number of languages to show.
 * @param query.exclude_repo Comma-separated repositories to exclude.
 * @param query.size_weight Weight given to language size.
 * @param query.count_weight Weight given to language repository count.
 * @param query.custom_title Custom card title.
 * @param query.locale Locale.
 * @param query.border_radius Card border radius.
 * @param query.role Comma-separated owner affiliations.
 * @param query.disable_animations Whether to disable all animations.
 * @param query.hide_progress Whether to hide the progress bars.
 * @param query.hide_values Whether to hide the language values.
 * @param query.stats_format Whether to show bytes or percentages.
 * @param query.repo_owners Comma-separated repository owners to aggregate.
 * @param query.repo-owners Alias for `repo_owners`.
 * @param pat Optional PAT override.
 * @returns The rendered card, or a rendered error.
 */
export default async (
  {
    username,
    hide,
    hide_title,
    hide_border,
    card_width,
    layout,
    langs_count,
    exclude_repo,
    size_weight,
    count_weight,
    custom_title,
    locale,
    border_radius,
    role,
    disable_animations,
    hide_progress,
    hide_values,
    stats_format,
    repo_owners,
    "repo-owners": repoOwnersAlias,
    ...remainingParams
  }: TopLangsApiQuery,
  pat: string | null = null,
): Promise<ApiResult> => {
  const rawRepoOwners = repo_owners ?? repoOwnersAlias;
  const colorParams = pickColorParams(remainingParams);

  const invalidColorInput = findInvalidColorParam(colorParams);

  if (invalidColorInput) {
    return {
      status: "error - permanent",
      content: renderError({
        message: "Something went wrong",
        secondaryMessage: `Invalid color input for parameter "${invalidColorInput}"`,
      }),
    };
  }

  if (locale && !isLocaleAvailable(locale)) {
    return {
      status: "error - permanent",
      content: renderError({
        message: "Something went wrong",
        secondaryMessage: "Locale not found",
        renderOptions: colorParams,
      }),
    };
  }

  if (
    (username && !SAFE_PATTERN.test(username)) ||
    (rawRepoOwners && !SAFE_PATTERN.test(rawRepoOwners))
  ) {
    return {
      status: "error - permanent",
      content: renderError({
        message: "Something went wrong",
        secondaryMessage: "Username or owner contains unsafe characters",
        renderOptions: colorParams,
      }),
    };
  }

  const layoutParsed = parseEnum(layout, LAYOUTS);
  if (layout !== undefined && layoutParsed === undefined) {
    return {
      status: "error - permanent",
      content: renderError({
        message: "Something went wrong",
        secondaryMessage: "Incorrect layout input",
        renderOptions: colorParams,
      }),
    };
  }

  const statsFormatParsed = parseEnum(stats_format, STATS_FORMATS);
  if (stats_format !== undefined && statsFormatParsed === undefined) {
    return {
      status: "error - permanent",
      content: renderError({
        message: "Something went wrong",
        secondaryMessage: "Incorrect stats_format input",
        renderOptions: colorParams,
      }),
    };
  }

  const borderRadius = parseBorderRadius(border_radius, colorParams);
  if (!borderRadius.ok) {
    return borderRadius.error;
  }

  try {
    const topLangs = await fetchTopLanguages(
      username,
      parseArray(exclude_repo),
      size_weight === undefined ? undefined : Number(size_weight),
      count_weight === undefined ? undefined : Number(count_weight),
      parseArray(role),
      pat,
      rawRepoOwners === undefined ? undefined : parseArray(rawRepoOwners),
    );

    return {
      status: "success",
      content: renderTopLanguages(topLangs, {
        ...colorParams,
        custom_title,
        hide_title: parseBoolean(hide_title),
        hide_border: parseBoolean(hide_border),
        card_width: parseInteger(card_width),
        hide: parseArray(hide),
        layout: layoutParsed,
        langs_count: parseInteger(langs_count),
        border_radius: borderRadius.value,
        locale: locale?.toLowerCase(),
        disable_animations: parseBoolean(disable_animations),
        hide_progress: parseBoolean(hide_progress),
        hide_values: parseBoolean(hide_values),
        stats_format: statsFormatParsed,
      }),
    };
  } catch (err) {
    if (err instanceof Error) {
      return {
        status: "error - temporary",
        error: describeError(err),
        content: renderError({
          message: err.message,
          secondaryMessage: retrieveSecondaryMessage(err),
          renderOptions: {
            ...colorParams,
            show_repo_link: !(err instanceof MissingParamError),
          },
        }),
      };
    }
    return {
      status: "error - temporary",
      content: renderError({
        message: "An unknown error occurred",
        renderOptions: colorParams,
      }),
    };
  }
};
