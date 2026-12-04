import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { renderDiagramSvg, renderDiagramView } from '../../../packages/visuals/src/index.ts';

const schema = JSON.parse(await readFile(new URL('../../../packages/visuals/diagram.schema.json', import.meta.url), 'utf8'));
const validate = new Ajv2020({ strict: false }).compile(schema);
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=";
const jpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAAgADADASIAAhEBAxEB/8QAGwAAAgIDAQAAAAAAAAAAAAAAAAUGBwEDBAj/xAAwEAABAgMFBgUEAwAAAAAAAAABAgMABBEFBiExURIVQWOi4RQiMlJxByMkM2Ghwf/EABgBAAMBAQAAAAAAAAAAAAAAAAMEBgEC/8QAIBEAAQQABwEAAAAAAAAAAAAAAQACAxEEBRIUIVKhFf/aAAwDAQACEQMRAD8AuiCCFtp3hs2yJmWlpyZS25MGiR7R7laCuFf8BImQCeAqVMgCTQYmMqQpPqSR8iOqTQnZK6eatPiN60JcSUqGELun0uqkJ0tGktgggg6Kojey/UvZTbsnZziXp8EoUqlUsanQn+OBBrlQ1g44t5xTji1LWslSlKNSonMkwq31yOvtBvrkdfaKCLAvjFAJHfwdvCrOuJftVnKbsy03fxsEtPKP69EqPt0PD4yst2aU4nZA2Qc8c48zb65HX2iQSn1QtWTsVdlto0S2/t+dpHFINPih4Y04UVnyl73a2t5Wb7D3ZPhUxvlfqYbnDZ9kuKZ8O5916mKlpPpAPAEY65ZZu7q31l7wK8K+hMtOgVCNqqXcMSn+/LpxONKT31yOvtBvrkdfaDHLHFuml19CDt4V/9k=";
const document = (extra = {}) => ({ body: {kind:'image',id:'photo',src:png,alt:'A & B <sample>',width:120,height:100,...extra} });
const source = extra => JSON.stringify(document(extra));

test('embedded PNG and JPEG use fixed viewports, safe alt text and portable fitting', () => {
  for (const src of [png,jpeg]) {
    for (const [fit,aspect] of [['contain','xMidYMid meet'],['cover','xMidYMid slice'],['stretch','none']]) {
      assert.equal(validate(document({src,fit})),true,JSON.stringify(validate.errors));
      for (const theme of ['light','dark']) {
        const svg = renderDiagramSvg(source({src,fit}),theme);
        assert.ok(svg.includes('href="' + src + '"'));
        assert.ok(svg.includes('preserveAspectRatio="' + aspect + '"'));
        assert.match(svg,/aria-label="A &amp; B &lt;sample&gt;"/);
        assert.match(svg,/<image[^>]*width="120" height="100"/);
        assert.doesNotMatch(svg,/data-visual-key|<script|NaN/);
      }
    }
  }
  assert.match(renderDiagramView(source({description:'Image details'})).svg,/data-visual-key="element:photo"/);
});

test('raster validation rejects remote, executable, malformed and oversized data', () => {
  const bad = [
    'https://example.org/image.png','file:///image.png','javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zy8+','data:image/gif;base64,R0lG',
    png.replace('image/png','image/jpeg'),jpeg.replace('image/jpeg','image/png'),
    png.slice(0,-8),jpeg.slice(0,-8),png+'\n',
    'data:image/png;base64,'+'A'.repeat(16004),
    png.replace('iVBOR','iVBOS')
  ];
  for (const src of bad) assert.throws(() => renderDiagramSvg(source({src})),/Diagram/);
  const bytes = Buffer.from(jpeg.split(',')[1],'base64');
  const sof = bytes.indexOf(Buffer.from([255,192]));
  assert.ok(sof > 0);
  bytes.writeUInt16BE(1025,sof+7);
  assert.throws(() => renderDiagramSvg(source({src:'data:image/jpeg;base64,'+bytes.toString('base64')})),/1024/);
  for (const extra of [{alt:''},{width:undefined},{height:0},{fit:'unknown'},{style:{radius:5}},{text:'not a caption'}]) {
    assert.equal(validate(document(extra)),false,JSON.stringify(extra));
    assert.throws(() => renderDiagramSvg(source(extra)),/Diagram/);
  }
  assert.throws(() => renderDiagramSvg(JSON.stringify({body:{kind:'node',title:'A',src:png}})),/require image/);
});
