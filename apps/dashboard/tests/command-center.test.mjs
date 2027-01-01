import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { COMMAND_COPY, COMMAND_TASKS, buildTaskCommands, rankCommands, readTagUid } from "../src/lib/command-center.ts";
import { DASHBOARD_DESTINATIONS } from "../src/lib/dashboard-destination-policy.ts";

const everything = COMMAND_TASKS.map(({ destination }) => ({ destination, href: DASHBOARD_DESTINATIONS[destination].href }));
const first = (query, locale = "es-AR") => rankCommands(buildTaskCommands(everything, locale), query)[0]?.id;

test("encuentra la tarea con las palabras de la persona, sin tildes y en frases", () => {
  assert.equal(first("foto"), "task-batches");
  assert.equal(first("quiero dar un premio"), "task-rewards");
  assert.equal(first("reclamo"), "task-leadsTickets");
  assert.equal(first("opinión"), "task-experiences");
  assert.equal(first("contraseña"), "task-mfa");
  assert.equal(first("invitar a alguien"), "task-users");
  assert.equal(first("trocar foto", "pt-BR"), "task-batches");
  assert.equal(first("complaints", "en"), "task-leadsTickets");
  assert.equal(first("zzzz"), undefined);
});

test("solo ofrece destinos que la persona ya puede abrir", () => {
  assert.deepEqual(buildTaskCommands([], "es-AR"), []);
  const some = buildTaskCommands([everything[0]], "es-AR");
  assert.equal(some.length, 1);
  assert.equal(some[0].href, everything[0].href);
});

test("reconoce un UID pegado con cualquier separador y no confunde otras palabras", () => {
  assert.equal(readTagUid("04:74:85:6a:0b:10:90"), "0474856A0B1090");
  assert.equal(readTagUid(" 0474856a0b1090 "), "0474856A0B1090");
  assert.equal(readTagUid("foto"), null);
  assert.equal(readTagUid("0474856A0B10"), null);
});

test("las tareas y los textos existen en los tres idiomas", () => {
  for (const locale of ["es-AR", "pt-BR", "en"]) {
    for (const task of COMMAND_TASKS) assert.ok(task.text[locale].every((value) => value.length > 4), `${task.destination} ${locale}`);
    assert.deepEqual(Object.keys(COMMAND_COPY[locale]), Object.keys(COMMAND_COPY["es-AR"]));
  }
});

test("el panel monta el buscador con los destinos autorizados y el índice de pantalla", async () => {
  const [shell, component] = await Promise.all(["dashboard-shell", "command-center"].map((name) => readFile(new URL(`../src/components/${name}.tsx`, import.meta.url), "utf8")));
  assert.match(shell, /<CommandCenter destinations=\{authorizedTaskItems\}/);
  assert.match(shell, /<PageIndex locale=\{locale\}/);
  assert.match(component, /dialog\.showModal\(\)/);
  assert.match(component, /role="combobox"/);
  assert.match(component, /aria-activedescendant/);
  assert.match(component, /prefers-reduced-motion/);
});
