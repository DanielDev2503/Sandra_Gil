import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeProductDescriptionHtml } from '../lib/sanitize-html';

describe('sanitizeProductDescriptionHtml', () => {
  it('preserves allowed rich-text formatting tags', () => {
    const input =
      '<p>Vela <strong>artesanal</strong> de <b>cera de soya</b> con <em>aroma</em> <i>botánico</i>.<br />Ideal para regalar.</p>' +
      '<ul><li>Duración: 40h</li></ul>' +
      '<ol><li>Recortar pabilo</li></ol>' +
      '<small>Hecho a mano en Bogotá</small>';

    const result = sanitizeProductDescriptionHtml(input);

    assert.equal(
      result,
      '<p>Vela <strong>artesanal</strong> de <b>cera de soya</b> con <em>aroma</em> <i>botánico</i>.<br />Ideal para regalar.</p>' +
        '<ul><li>Duración: 40h</li></ul>' +
        '<ol><li>Recortar pabilo</li></ol>' +
        '<small>Hecho a mano en Bogotá</small>'
    );
  });

  it('strips attributes and event handlers from allowed tags', () => {
    const input =
      '<p class="lead" style="color:red" onclick="alert(1)" data-test="1">Texto <strong onmouseover="evil()">seguro</strong></p>';

    const result = sanitizeProductDescriptionHtml(input);

    assert.equal(result, '<p>Texto <strong>seguro</strong></p>');
  });

  it('strips disallowed tags and inert security marker attributes while preserving inner text', () => {
    const markerHtml = '<div data-security-marker="desc-html-injected">Inert marker</div>';

    const result = sanitizeProductDescriptionHtml(markerHtml);

    assert.equal(result, 'Inert marker');
    assert.ok(!result.includes('<div'));
    assert.ok(!result.includes('data-security-marker'));
  });

  it('removes script, style, iframe, img, and svg payloads completely', () => {
    const input =
      '<p>Descripción segura</p>' +
      '<script>alert("xss")</script>' +
      '<style>body{display:none}</style>' +
      '<img src="x" onerror="alert(1)" />' +
      '<iframe src="https://evil.example"></iframe>' +
      '<svg onload="alert(1)"><circle r="10" /></svg>';

    const result = sanitizeProductDescriptionHtml(input);

    assert.equal(result, '<p>Descripción segura</p>');
    assert.ok(!result.includes('script'));
    assert.ok(!result.includes('alert'));
    assert.ok(!result.includes('style'));
    assert.ok(!result.includes('iframe'));
    assert.ok(!result.includes('onerror'));
    assert.ok(!result.includes('svg'));
  });

  it('handles null, undefined, and whitespace-only inputs', () => {
    assert.equal(sanitizeProductDescriptionHtml(null), '');
    assert.equal(sanitizeProductDescriptionHtml(undefined), '');
    assert.equal(sanitizeProductDescriptionHtml('   '), '');
  });
});
