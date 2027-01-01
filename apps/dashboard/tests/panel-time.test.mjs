import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as panelTime from "../src/lib/panel-time.ts";
import { formatPanelTimestamp, hourRange, panelHour, strongestHour } from "../src/lib/panel-time.ts";

const src = new URL("../src/", import.meta.url);
const hours = (values) => Array.from({ length: 24 }, (_, hour) => ({ hour, count: values[hour] || 0 }));

test("panel times are Argentine, also across midnight and with invalid dates", () => {
  assert.equal(formatPanelTimestamp("2027-01-01T02:30:00Z"), "31/12/2026, 23:30 h");
  assert.equal(formatPanelTimestamp("2027-01-01T03:00:00Z"), "01/01/2027, 00:00 h");
  assert.equal(formatPanelTimestamp(null), "No informado por la fuente");
  assert.equal(formatPanelTimestamp("ayer"), "No informado por la fuente");
  assert.equal(panelHour("2027-01-01T02:30:00Z"), 23);
  assert.equal(panelHour(null), null);
  assert.equal(hourRange(23), "23 a 24 h");
});

test("a strong hour is only announced with enough readings and a single winner", () => {
  assert.equal(strongestHour(hours({ 3: 3, 19: 1 })).clear, false);
  assert.equal(strongestHour(hours({ 20: 12, 9: 5 })).clear, true);
  assert.equal(strongestHour(hours({ 20: 9, 9: 9 })).clear, false);
  assert.deepEqual(strongestHour(hours({})).top, []);
});

test("the hours chart answers first and never oversells few readings", async () => {
  const code = ts.transpileModule(await readFile(new URL("components/reading-hours-chart.tsx", src), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const loaded = { exports: {} };
  const require = createRequire(import.meta.url);
  new Function("require", "module", "exports", code)((id) => id.endsWith(".module.css") ? {} : id === "../lib/panel-time" ? panelTime : require(id), loaded, loaded.exports);
  const { ReadingHoursChart } = loaded.exports;
  const html = (values) => renderToStaticMarkup(React.createElement(ReadingHoursChart, { hours: hours(values) }));
  assert.match(html({ 20: 12, 9: 5 }), /Te leen más de 20 a 21 h<\/strong><span>12 de 17 lecturas/);
  assert.match(html({ 3: 3, 19: 1 }), /Todavía no hay un horario fuerte<\/strong><span>Con 4 lecturas/);
  assert.match(html({ 3: 7, 19: 7 }), /2 horas comparten el máximo, con 7 lecturas cada una/);
  assert.match(html({ 3: 3, 19: 1 }), /<li><span>3 a 4 h<\/span><b>3 lecturas<\/b><\/li><li><span>19 a 20 h<\/span><b>1 lectura<\/b><\/li>/);
});

test("server-rendered screens always say which time zone they use", async () => {
  const files = (await readdir(src, { recursive: true })).filter((path) => /\.tsx$/.test(path));
  for (const path of files) {
    const source = await readFile(new URL(path.split("/").map(encodeURIComponent).join("/"), src), "utf8");
    if (/^\s*["']use client["']/.test(source)) continue;
    for (const [call] of source.matchAll(/(?:DateTimeFormat|toLocaleDateString|toLocaleTimeString)\((?:[^()]|\([^()]*\))*\)/g)) assert.match(call, /timeZone/, `${path}: ${call.slice(0, 90)}`);
  }
});
