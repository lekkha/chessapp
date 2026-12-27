/**
 * Google's free plan may not serve users in the European Economic Area, Switzerland or the
 * United Kingdom. Codes are ISO 3166-1. The second EU line lists parts of France and Finland
 * that have their own codes.
 */
const COUNTRIES_NOT_SERVED = new Set(
  [
    "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK",
    "AX GF GP MF MQ RE YT",
    "IS LI NO",
    "CH GB",
  ].flatMap((codes) => codes.split(" ")),
);

/** An unknown country is served: Vercel adds the country online, but it is missing locally. */
export function isCountryServed(countryCode: string | null): boolean {
  return countryCode === null || !COUNTRIES_NOT_SERVED.has(countryCode.toUpperCase());
}
