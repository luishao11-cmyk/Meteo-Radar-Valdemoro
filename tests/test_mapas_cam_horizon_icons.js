"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("mapas-cam.html", "utf8");
const start = html.indexOf("    function hourlyWindow(");
const end = html.indexOf("    function forecastStartIndex(", start);
assert.notEqual(start, -1, "No se encuentra hourlyWindow");
assert.notEqual(end, -1, "No se encuentra el final de weatherFor");

const WEATHER = {
  0: ["☀️", "Despejado"],
  1: ["🌤️", "Mayormente despejado"],
  2: ["⛅", "Parcialmente nuboso"],
  3: ["☁️", "Cubierto"],
  61: ["🌧️", "Lluvia débil"],
  95: ["⛈️", "Tormenta"]
};
const context = {
  WEATHER,
  valid: value => value !== null && value !== undefined && Number.isFinite(Number(value)),
  total: values => {
    const validValues = (values || []).filter(value => value !== null && value !== undefined && Number.isFinite(Number(value)));
    return validValues.length ? validValues.reduce((sum, value) => sum + Number(value), 0) : null;
  },
  average: values => {
    const validValues = (values || []).filter(value => value !== null && value !== undefined && Number.isFinite(Number(value)));
    return validValues.length ? validValues.reduce((sum, value) => sum + Number(value), 0) / validValues.length : null;
  }
};
vm.runInNewContext(
  html.slice(start, end) +
  "\nthis.weatherFor = weatherFor; this.hourlyWindow = hourlyWindow;",
  context
);

const times = Array.from({length: 72}, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 24, i));
  return d.toISOString().slice(0, 16);
});
const hourly = {
  time: times,
  weather_code: [
    ...Array(24).fill(0),
    ...Array(24).fill(61),
    ...Array(24).fill(95)
  ],
  precipitation: [
    ...Array(24).fill(0),
    ...Array(24).fill(0.2),
    ...Array(24).fill(0)
  ],
  rain: [
    ...Array(24).fill(0),
    ...Array(24).fill(0.2),
    ...Array(24).fill(0)
  ],
  cloud_cover: [
    ...Array(24).fill(5),
    ...Array(24).fill(95),
    ...Array(24).fill(80)
  ]
};
const block = {hourly};
const h24 = context.weatherFor(block, null, 0, 24);
const h48 = context.weatherFor(block, null, 0, 48);
const h72 = context.weatherFor(block, null, 0, 72);

assert.equal(h24[0], "☀️", "24 h debe representar la primera ventana despejada");
assert.equal(h48[0], "🌧️", "48 h debe incluir la lluvia de la segunda ventana");
assert.equal(h72[0], "⛈️", "72 h debe priorizar la tormenta de la tercera ventana");
assert.notEqual(h24[0], h48[0], "24 h y 48 h no deben reutilizar el mismo icono");
assert.notEqual(h48[0], h72[0], "48 h y 72 h no deben reutilizar el mismo icono");
assert.equal(context.weatherFor(block, null, 24, 24)[2], 61, "Debe respetar un inicio desplazado");
assert.equal(context.weatherFor(block, null, 48, 24)[2], 95, "Debe respetar la ventana de 48–72 h");

console.log("OK: los símbolos se calculan con la ventana seleccionada 24/48/72 h.");
