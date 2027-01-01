/**
 * The letters a name takes on a `gw-mark`, and its color. The colors'
 * contrast is tested with the themes, in the tokens package.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { markHue, markLetters } from "./mark.js";

test("a name's letters", () => {
  expect(
    Object.fromEntries(
      [
        "General",
        "Home Assistant",
        "weather-station",
        "acme/weather_station",
        "acme/api",
        "Ada's notes",
        "Éclair",
        "ångström lab",
        "مشروع جديد",
        "東京 天気",
        "x",
        "🌱 garden",
        "",
      ].map((name) => [name, markLetters(name)]),
    ),
  ).toEqual({
    General: "Ge",
    "Home Assistant": "HA",
    "weather-station": "WS",
    "acme/weather_station": "WS",
    "acme/api": "Ap",
    "Ada's notes": "AN",
    Éclair: "Éc",
    "ångström lab": "ÅL",
    "مشروع جديد": "م\u200Cج",
    "東京 天気": "東",
    x: "X",
    "🌱 garden": "Ga",
    "": "",
  });
});

test("a name's color is always the same", () => {
  expect(markHue("Weather Station")).toBe(markHue(" weather station"));
  expect(
    ["General", "Kite", "Lantern", "Orchard", "Harbor"].map(markHue),
  ).toEqual(["teal", "purple", "green", "blue", "slate"]);
});
