import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

test("la versión en portugués se escribe con acentos y cedilla", async () => {
  const [pricing, roi, chat, widget, docs, landing] = await Promise.all([
    read("components/pricing-quote-configurator.tsx"), read("components/pricing-roi-calculator.tsx"), read("app/api/assistant/chat/route.ts"),
    read("components/sales-chat-widget.tsx"), read("app/docs/docs-integration-console.tsx"), read("components/landing-sections.tsx"),
  ]);
  for (const [source, phrases] of [
    [pricing, ["Nível de segurança", "Impressão / packaging", "Operação offline"]],
    [roi, ["Valor endereçável", "Modelo de decisão transparente"]],
    [chat, ["são perfis de tag NFC, não códigos de pagamento", "Tokenização é premium e opcional", "não parcerias oficiais salvo acordo público assinado"]],
    [widget, ["Olá, preciso de proposta para 50k garrafas com tags 424.", "Seu navegador não suporta ditado por voz.", "Ligação telefônica"]],
    [docs, ["Integração guiada", "Não foi possível copiar", "Seções da documentação"]],
    [landing, ["Camadas de confiança para produtos físicos", "engenheiro de informática e de telecomunicações"]],
  ]) for (const phrase of phrases) assert.ok(source.includes(phrase), phrase);
  for (const source of [pricing, roi, widget, docs]) assert.doesNotMatch(source, /\b(nao|voce|seguranca|confianca)\b|[a-z]{4,}(cao|coes)\b/);
});

test("los verbos no se confunden con adjetivos ni sustantivos al acentuar", async () => {
  const [stack, verticals, content, home, sommelier, demo] = await Promise.all([
    read("app/stack/page.tsx"), read("lib/platform-verticals.ts"), read("lib/landing-content.ts"), read("components/home-sections.tsx"),
    read("app/sun/sun-demo-sommelier.ts"), read("app/(public)/demo-lab/demo-lab-client.tsx"),
  ]);
  // "autentica", "publica" y "gerencia" como verbos van sin acento en portugués.
  assert.ok(stack.includes("não autentica sozinho o objeto físico"));
  assert.ok(verticals.includes("NFC não autentica, por si só,"));
  assert.ok(content.includes("Sua marca publica a informação"));
  assert.ok(home.includes("A empresa publica e governa"));
  assert.ok(sommelier.includes("A vinícola publica práticas"));
  assert.ok(demo.includes("a nexID gerencia o material"));
  for (const source of [stack, verticals, content, home, sommelier, demo]) assert.doesNotMatch(source, /não autêntica|marca pública a informação|nexID gerência o/);
  // El castellano no recibe acentos del portugués.
  assert.ok(demo.includes("Todavía no libera beneficios ni reclamo de dueño."));
  assert.doesNotMatch(demo, /no libera benefícios|no habilita benefícios/);
});

test("el asistente compara sin acentos: sus palabras clave no se acentúan", async () => {
  const chat = await read("app/api/assistant/chat/route.ts");
  assert.match(chat, /\.normalize\("NFD"\)/);
  assert.match(chat, /"sem internet", "sem sinal", "sem conexao", "sem rede"/);
  assert.doesNotMatch(chat, /"sem conexão"/);
});
