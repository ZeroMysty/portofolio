import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const loaderRequire = createRequire(import.meta.url);

const transpileTypeScript = (module, filename) => {
  const source = readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;

  module._compile(output, filename);
};

loaderRequire.extensions[".ts"] = transpileTypeScript;
loaderRequire.extensions[".tsx"] = transpileTypeScript;
loaderRequire.extensions[".css"] = (module) => {
  module.exports = {
    __esModule: true,
    default: new Proxy({}, { get: (_, property) => property }),
  };
};

const { LoadingScreen } = loaderRequire("../components/loading-screen.tsx");
const { LoadingProgress } = loaderRequire("../components/loading-progress.tsx");
const { GeometricFace } = loaderRequire("../components/geometric-face.tsx");
const { PortfolioExperience } = loaderRequire("../components/portfolio-experience.tsx");
const {
  getProjectForShard,
  getProjectIndex,
} = loaderRequire("../components/portfolio-projects.ts");
const { SplashScreen } = loaderRequire("../components/splash-screen.tsx");

function getPathData(markup) {
  return Array.from(markup.matchAll(/<path\b[^>]*\sd="([^"]+)"/g), ([, path]) => path);
}

test("starts the loading progress at zero accessibly", () => {
  const markup = renderToStaticMarkup(React.createElement(LoadingScreen));

  assert.match(markup, /aria-label="Memuat portofolio"/);
  assert.match(markup, /role="progressbar"/);
  assert.match(markup, /aria-valuenow="0"/);
  assert.match(markup, /0%/);
  assert.match(markup, /style="width:0%"/);
});

test("keeps the loading bar, percentage, and accessible value synchronized", () => {
  const markup = renderToStaticMarkup(
    React.createElement(LoadingProgress, { progress: 42 }),
  );

  assert.match(markup, /aria-valuenow="42"/);
  assert.match(markup, /aria-valuetext="42 persen"/);
  assert.match(markup, /42%/);
  assert.match(markup, /style="width:42%"/);
});

test("renders the visual artwork as inline SVG", () => {
  const markup = renderToStaticMarkup(
    React.createElement(PortfolioExperience),
  );

  assert.ok((markup.match(/<svg/g) || []).length >= 3);
  assert.doesNotMatch(markup, /<img\b/);
});

test("renders the portfolio controls without rectangular project cards", () => {
  const markup = renderToStaticMarkup(
    React.createElement(SplashScreen, {
      activeProjectIndex: 0,
      isProjectZoomed: false,
      onNavigate: () => {},
    }),
  );

  assert.match(markup, /Work/);
  assert.match(markup, /About/);
  assert.match(markup, /Service/);
  assert.match(markup, /Afterform Studio/);
  assert.match(markup, /aria-label="Proyek sebelumnya"/);
  assert.match(markup, /aria-label="Proyek berikutnya"/);
  assert.doesNotMatch(markup, /<article\b/);
  assert.doesNotMatch(markup, /Konten proyek akan ditambahkan/);
});

test("keeps the active camera target separate from the repeated project index", () => {
  const markup = renderToStaticMarkup(
    React.createElement(LoadingScreen, {
      stage: "mosaic",
      activeProjectIndex: 4,
      activeShardIndex: 4,
      isProjectZoomed: true,
    }),
  );

  assert.match(markup, /aria-hidden="true"/);
  assert.equal((markup.match(/data-project-id=/g) || []).length, 17);
  assert.match(markup, /data-project-zoomed="true"/);
  assert.match(markup, /data-camera-index="4"/);
  assert.match(markup, /\/projects\/project-01\.jpg/);
  const activeShard = markup.match(
    /<g\b[^>]*data-project-active="true"[^>]*>/,
  );
  assert.ok(activeShard);
  assert.match(activeShard[0], /data-project-id="project-05"/);
});

test("keeps every SVG project shard available after the explosion", () => {
  const markup = renderToStaticMarkup(
    React.createElement(GeometricFace, {
      stage: "mosaic",
      activeProjectIndex: 0,
      isProjectZoomed: false,
    }),
  );

  assert.equal((markup.match(/class="projectShard"/g) || []).length, 17);
  assert.match(markup, /data-project-id="project-17"/);
});

test("arranges the mosaic around the large right-side shard", () => {
  const markup = renderToStaticMarkup(
    React.createElement(GeometricFace, { stage: "mosaic" }),
  );
  const getShard = (projectId) =>
    markup.match(
      new RegExp(`<g\\b(?=[^>]*data-project-id="${projectId}")[^>]*>`),
    )?.[0];
  const topLeft = getShard("project-01");
  const topCenter = getShard("project-02");
  const leftSide = getShard("project-07");
  const rightSide = getShard("project-09");
  const upperCenter = getShard("project-10");
  const lowerEdge = getShard("project-13");
  const lowerLeft = getShard("project-14");
  const lowerCenter = getShard("project-16");

  assert.ok(topLeft);
  assert.match(topLeft, /--fragment-x:-196\.5px/);
  assert.match(topLeft, /--fragment-scale-x:1\.78/);
  assert.match(topLeft, /--fragment-scale-y:0\.77/);
  assert.ok(topCenter);
  assert.match(topCenter, /--fragment-scale-x:1\.1/);
  assert.match(topCenter, /--fragment-scale-y:0\.73/);
  assert.ok(leftSide);
  assert.match(leftSide, /--fragment-scale-y:0\.598/);
  assert.ok(rightSide);
  assert.match(rightSide, /--fragment-scale-x:1\.525/);
  assert.ok(upperCenter);
  assert.match(upperCenter, /--fragment-x:-55\.5px/);
  assert.ok(lowerLeft);
  assert.match(lowerLeft, /--fragment-x:-64\.5px/);
  assert.match(lowerLeft, /--fragment-y:126px/);
  assert.ok(lowerEdge);
  assert.match(lowerEdge, /--fragment-y:300px/);
  assert.ok(lowerCenter);
  assert.match(lowerCenter, /--fragment-x:-57px/);
});

test("renders all uploaded logo fragments only in the splash header", () => {
  const splashMarkup = renderToStaticMarkup(
    React.createElement(SplashScreen, {
      activeProjectIndex: 0,
      isProjectZoomed: false,
      onNavigate: () => {},
    }),
  );
  const loadingMarkup = renderToStaticMarkup(React.createElement(LoadingScreen));
  const logoReferences = Array.from(
    splashMarkup.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g),
    ([, src]) => src,
  );

  assert.match(splashMarkup, /role="img" aria-label="Afterform"/);
  assert.doesNotMatch(splashMarkup, /<image\b/);
  assert.deepEqual(logoReferences, [
    "/Icon/Vector.svg",
    ...Array.from({ length: 25 }, (_, index) => `/Icon/Vector-${index + 1}.svg`),
  ]);
  assert.doesNotMatch(loadingMarkup, /\/Icon\/Vector/);
});

test("starts the portfolio experience on the loading frame", () => {
  const markup = renderToStaticMarkup(React.createElement(PortfolioExperience));

  assert.match(markup, /data-stage="loading"/);
  assert.match(markup, /aria-valuenow="0"/);
});

test("loops project navigation from the last project to the first in both directions", () => {
  assert.equal(typeof getProjectIndex, "function");
  assert.equal(getProjectIndex(16, 1), 0);
  assert.equal(getProjectIndex(0, -1), 16);
  assert.equal(getProjectIndex(8, 1), 9);
  assert.equal(getProjectIndex(2, 1, 3), 0);
  assert.equal(getProjectIndex(0, -1, 3), 2);
});

test("reuses a short project list across all SVG shards", () => {
  const projects = [
    { id: "project-a", title: "Project A" },
    { id: "project-b", title: "Project B" },
    { id: "project-c", title: "Project C" },
  ];

  assert.equal(getProjectForShard(projects, 0), projects[0]);
  assert.equal(getProjectForShard(projects, 3), projects[0]);
  assert.equal(getProjectForShard(projects, 4), projects[1]);
});

test("uses the original Figma face paths", () => {
  const figmaSvg = readFileSync(
    new URL("../public/Crystals/Full Part.svg", import.meta.url),
    "utf8",
  );
  const exportedPaths = getPathData(figmaSvg);
  const renderedPaths = getPathData(
    renderToStaticMarkup(
      React.createElement(GeometricFace, { stage: "loading" }),
    ),
  );

  assert.ok(exportedPaths.length > 0);
  assert.ok(exportedPaths.every((path) => renderedPaths.includes(path)));
});
