import assert from "node:assert/strict";
import test from "node:test";
import { createSearch, excerpt, otherLayout, stem } from "../client/search.mjs";

const find = createSearch([
  { url: "/a", title: "Хранилище", heading: "", text: "Аликвоты размещают в ячейках коробки" },
  { url: "/b", title: "Пациенты", heading: "Регистрация", text: "Создайте карточку пациента и госпитализацию" },
  { url: "/c", title: "Поиск", heading: "Отчёты", text: "Найдите запись и выгрузите XLSX" },
]);
const first = (query) => find(query)[0]?.url;

test("forms of a word have one stem", () => {
  for (const forms of [["аликвота", "аликвоты", "аликвотами", "аликвоту"], ["пациент", "пациента", "пациентов"], ["хранилище", "хранилища", "хранилищах"], ["размещать", "размещают"], ["новая", "новый", "новую"]])
    assert.equal(new Set(forms.map(stem)).size, 1, forms.map(stem).join());
});
test("finds by another form, by a beginning, by ё and е", () => {
  assert.equal(first("аликвотами"), "/a");
  assert.equal(first("госпит"), "/b");
  assert.equal(first("отчеты"), "/c");
  assert.equal(first("карточка пациентов"), "/b");
});
test("finds with the wrong keyboard layout and with a typo", () => {
  assert.equal(otherLayout("gfwbtyn"), "пациент");
  assert.equal(first("gfwbtyn"), "/b");
  assert.equal(first("хранилеще"), "/a");
});
test("a word that is nowhere does not hide the others", () => {
  assert.equal(first("квазар пациента"), "/b");
});
test("nothing is found for an unknown or empty query", () => {
  assert.deepEqual(find("квазар"), []);
  assert.deepEqual(find("  "), []);
});
test("marks the found word", () => {
  assert.ok(excerpt("Создайте карточку пациента", "пациентов").some(([text, hit]) => hit && text === "пациента"));
});

test("finds English words by another form and with the Russian layout", () => {
  for (const forms of [["aliquot", "aliquots"], ["place", "places", "placed", "placing"], ["study", "studies"], ["box", "boxes"], ["storage"], ["scan", "scanned", "scanning"]])
    assert.equal(new Set(forms.map(stem)).size, 1, forms.map(stem).join());
  const search = createSearch([
    { url: "/en/a", title: "Storage", heading: "", text: "Aliquots are placed in the cells of a box" },
    { url: "/en/b", title: "Studies", heading: "Imaging", text: "Open the images of the patient" },
  ]);
  assert.equal(search("placing boxes")[0]?.url, "/en/a");
  assert.equal(search("study")[0]?.url, "/en/b");
  assert.equal(search("фдшйгще")[0]?.url, "/en/a");
  assert.ok(excerpt("Two studies of a patient", "study").some(([text, hit]) => hit && text === "studies"));
});
