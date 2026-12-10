const test = require("node:test");
const assert = require("node:assert/strict");
const { parsePagination } = require("../utils/validation");

test("parsePagination uses defaults when nothing is supplied", () => {
  assert.deepEqual(parsePagination(), { page: 1, limit: 20, skip: 0 });
  assert.deepEqual(parsePagination({}), { page: 1, limit: 20, skip: 0 });
});

test("parsePagination parses numeric strings and computes skip", () => {
  assert.deepEqual(parsePagination({ page: "3", limit: "10" }), {
    page: 3,
    limit: 10,
    skip: 20,
  });
});

test("parsePagination clamps limit to maxLimit", () => {
  assert.equal(parsePagination({ limit: "5000" }).limit, 100);
  assert.equal(parsePagination({ limit: "500" }, { maxLimit: 200 }).limit, 200);
});

test("parsePagination falls back on zero, negative or junk values", () => {
  assert.deepEqual(parsePagination({ page: "0", limit: "-4" }), { page: 1, limit: 20, skip: 0 });
  assert.deepEqual(parsePagination({ page: "abc", limit: "" }), { page: 1, limit: 20, skip: 0 });
});

test("parsePagination ignores array values from repeated query keys", () => {
  assert.deepEqual(parsePagination({ page: ["2", "9"], limit: ["1", "2"] }), {
    page: 1,
    limit: 20,
    skip: 0,
  });
});

test("parsePagination honours a custom defaultLimit", () => {
  assert.equal(parsePagination({}, { defaultLimit: 50, maxLimit: 200 }).limit, 50);
});
