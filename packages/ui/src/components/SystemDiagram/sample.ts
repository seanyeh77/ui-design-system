import type { SystemLoop, SystemUnit, SystemZone } from '../../index';

export const ROWS: SystemUnit[][] = [
  [
    { id: 'ct1', name: '冷卻水塔 1', kind: '開放式' },
    { id: 'ct2', name: '冷卻水塔 2', kind: '開放式' },
  ],
  [{ id: 'ch1', name: '冰水主機', kind: '離心式' }],
];

export const LOOPS: SystemLoop[] = [
  { id: 'cooling', name: '冷卻水', supply: { name: '冷卻水送水' }, return: { name: '冷卻水回水' } },
  { id: 'chilled', name: '冰水', supply: { name: '冰水送水' }, return: { name: '冰水回水' } },
];

export const ZONES: SystemZone[] = [
  { id: 'z1', name: '展覽廳', value: 23.4, unit: '°C' },
  { id: 'z2', name: '會議室 A', value: 24.1, unit: '°C' },
  { id: 'z3', name: '會議室 B', value: 26.8, unit: '°C', tone: 'warning', state: '注意' },
  { id: 'z4', name: '閱覽區', value: 22.6, unit: '°C' },
  { id: 'z5', name: '茶水間', value: 25.2, unit: '°C' },
  { id: 'z6', name: '控制室', value: 28.9, unit: '°C', tone: 'danger', state: '超過上限' },
  { id: 'z7', name: '倉庫', value: null },
  { id: 'z8', name: '大廳', value: 23.9, unit: '°C' },
];

/** n zones, for a long list. */
export const manyZones = (n: number): SystemZone[] =>
  Array.from({ length: n }, (_, i) => ({ id: 'm' + i, name: `區域 ${i + 1}`, value: 21 + ((i * 7) % 60) / 10, unit: '°C' }));
