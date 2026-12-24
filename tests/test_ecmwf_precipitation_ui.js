"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("index.html", "utf8");
const start = html.indexOf("    function normalizeECMWFPrecipitation(data) {");
const end = html.indexOf("\n    async function loadData()", start);
assert.notEqual(start, -1, "No se encuentra la normalización ECMWF en index.html");
assert.notEqual(end, -1, "No se encuentra el final de la función de normalización");

const source = html.slice(start, end);
const context = {};
vm.runInNewContext(source + "\nthis.normalizeECMWFPrecipitation = normalizeECMWFPrecipitation;", context);

const data = {
  models: {
    ecmwf: {
      hourly: { precipitation: [-0.2, 0, 1.4, null], rain: [-0.1, null, 0.3], snowfall: [-2] },
      daily: { precipitation_sum: [-0.7, 0, 2.1, null] }
    },
    gfs: {
      hourly: { precipitation: [-0.4, 0.5] },
      daily: { precipitation_sum: [-1.2] }
    },
    arome: {
      hourly: { precipitation: [-0.9] },
      daily: { precipitation_sum: [-0.8] }
    }
  }
};

context.normalizeECMWFPrecipitation(data);

assert.deepEqual(data.models.ecmwf.hourly.precipitation, [0, 0, 1.4, null]);
assert.deepEqual(data.models.ecmwf.hourly.rain, [0, null, 0.3]);
assert.deepEqual(data.models.ecmwf.daily.precipitation_sum, [0, 0, 2.1, null]);
assert.deepEqual(data.models.ecmwf.hourly.snowfall, [-2], "No debe alterar nieve");
assert.deepEqual(data.models.gfs.hourly.precipitation, [-0.4, 0.5], "No debe alterar GFS");
assert.deepEqual(data.models.arome.hourly.precipitation, [-0.9], "No debe alterar AROME");

console.log("OK: ECMWF negativo normalizado en la interfaz; nulos y otros modelos intactos.");
