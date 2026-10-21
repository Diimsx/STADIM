import { describe, it, expect } from 'vitest';
import { csvToPairText, findAmbiguousTokens } from '../../src/lib/parse/csv';
import { parsePairs } from '../../src/lib/parse/parseNumbers';

describe('csvToPairText', () => {
  it('CSV koma dengan titik desimal dan header', () => {
    const t = csvToPairText('x,y\n1.5,2.5\n3,4\n');
    expect(t).toBe('x\ty\n1.5\t2.5\n3\t4');
    const p = parsePairs(t);
    expect(p.header).toEqual(['x', 'y']);
    expect(p.x).toEqual([1.5, 3]);
    expect(p.y).toEqual([2.5, 4]);
  });
  it('titik koma = pemisah, koma = desimal (Excel Indonesia)', () => {
    const t = csvToPairText('1,5;2,5\r\n3;4');
    const p = parsePairs(t);
    expect(p.x).toEqual([1.5, 3]);
    expect(p.y).toEqual([2.5, 4]);
  });
  it('membuang BOM, kutip, dan baris kosong', () => {
    const t = csvToPairText('﻿"x","y"\r\n\r\n"1","2"\r\n');
    expect(t).toBe('x\ty\n1\t2');
  });
  it('berkas kosong', () => expect(csvToPairText('')).toBe(''));
});

describe('findAmbiguousTokens', () => {
  it('menandai 1.234 dan 2,500', () =>
    expect(findAmbiguousTokens('1.234\t5\n2,500\t6')).toEqual(['1.234', '2,500']));
  it('tidak menandai desimal yang jelas', () => {
    expect(findAmbiguousTokens('0.125\t3,5\n12,34\t1.5\n1.2345\t7')).toEqual([]);
  });
  it('unik dan dibatasi', () => {
    expect(findAmbiguousTokens('1.234\t1.234\n1.235\t1.236', 2)).toEqual(['1.234', '1.235']);
  });
  it('1.234.567 (ribuan jelas) tidak ditandai', () =>
    expect(findAmbiguousTokens('1.234.567\t2')).toEqual([]));
});
