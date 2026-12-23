import fs from 'fs';
import path from 'path';

import { parseSync } from '@babel/core';

// MUI v9 removed system props from Box and Grid. A prop such as display="flex" or mt={2}
// no longer styles anything: it is passed to the DOM as an attribute, with no error and
// no warning in production. Layout has to go in sx instead.
const systemProps = new Set([
  'm', 'mt', 'mr', 'mb', 'ml', 'mx', 'my', 'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'marginX', 'marginY',
  'p', 'pt', 'pr', 'pb', 'pl', 'px', 'py', 'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'paddingX', 'paddingY',
  'display', 'displayPrint', 'overflow', 'textOverflow', 'visibility', 'whiteSpace',
  'flexBasis', 'flexDirection', 'flexWrap', 'justifyContent', 'alignItems', 'alignContent', 'order', 'flex', 'flexGrow', 'flexShrink',
  'alignSelf', 'justifyItems', 'justifySelf', 'gap', 'columnGap', 'rowGap',
  'gridColumn', 'gridRow', 'gridAutoFlow', 'gridAutoColumns', 'gridAutoRows', 'gridTemplateColumns', 'gridTemplateRows', 'gridTemplateAreas', 'gridArea',
  'bgcolor', 'backgroundColor', 'zIndex', 'position', 'top', 'right', 'bottom', 'left', 'boxShadow',
  'width', 'maxWidth', 'minWidth', 'height', 'maxHeight', 'minHeight', 'boxSizing',
  'border', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderColor', 'borderRadius',
  'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'letterSpacing', 'lineHeight', 'textAlign', 'textTransform', 'typography',
]);
const checkedElements = new Set(['Box', 'Grid']);

const sourceFiles = (dir, found = []) => {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      sourceFiles(full, found);
    } else if (/\.jsx$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      found.push(full);
    }
  });
  return found;
};

const findSystemProps = (node, file, found) => {
  if (!node || typeof node.type !== 'string') { return; }
  if (node.type === 'JSXOpeningElement' && node.name.type === 'JSXIdentifier' && checkedElements.has(node.name.name)) {
    node.attributes
      .filter((a) => a.type === 'JSXAttribute' && a.name.type === 'JSXIdentifier' && systemProps.has(a.name.name))
      .forEach((a) => found.push(`${path.relative('src/app', file)}:${a.loc.start.line} <${node.name.name} ${a.name.name}=…>`));
  }
  Object.values(node).forEach((child) => {
    if (Array.isArray(child)) { child.forEach((c) => findSystemProps(c, file, found)); } else if (child && typeof child.type === 'string') { findSystemProps(child, file, found); }
  });
};

describe('layout props', () => {
  it('are written in sx on Box and Grid, never as system props', () => {
    const found = [];
    sourceFiles('src/app').forEach((file) => {
      const ast = parseSync(fs.readFileSync(file, 'utf8'), {
        babelrc: false,
        configFile: false,
        sourceType: 'module',
        parserOpts: { plugins: ['jsx'] },
      });
      findSystemProps(ast.program, file, found);
    });
    expect(found).toEqual([]);
  });
});
