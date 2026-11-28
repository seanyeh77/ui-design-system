// A made-up floor (40 × 24 m) for the story and tests: an L shape, a U shape, a zone with a hole, a zone in two pieces,
// a slender corridor, muted zones, two groups, a zone without data, attention, a forecast, and boundaries.
import type { FloorPlanEdge, FloorPlanGroup, FloorPlanZone, MultiPolygon } from './FloorPlan';

const rect = (x0: number, y0: number, x1: number, y1: number): number[][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export const SHELL: MultiPolygon = [[rect(0, 0, 40, 24)]];

export const ZONES: FloorPlanZone[] = [
  {
    id: 'a',
    name: '冷通道 A',
    value: 23.1,
    unit: '°C',
    detail: '進氣 21.8 °C',
    outline: [
      [
        [
          [2, 2],
          [14, 2],
          [14, 8],
          [8, 8],
          [8, 14],
          [2, 14],
        ],
      ],
    ],
    label: [5, 5],
  },
  {
    id: 'b',
    name: '機櫃區 B',
    value: 28.4,
    unit: '°C',
    tone: 'warning',
    state: '注意',
    detail: '進氣 26.1 °C',
    group: 'south',
    outline: [
      [
        [
          [16, 2],
          [28, 2],
          [28, 12],
          [24, 12],
          [24, 6],
          [20, 6],
          [20, 12],
          [16, 12],
        ],
      ],
    ],
    label: [22, 4],
  },
  {
    id: 'c',
    name: 'UPS 室',
    value: 24.6,
    unit: '°C',
    detail: '進氣 22.9 °C',
    group: 'south',
    outline: [[rect(30, 2, 38, 12), rect(33, 5, 35, 7.5)]],
    label: [34, 10],
  },
  {
    id: 'd',
    name: '儲電區 D',
    value: 25.8,
    unit: '°C',
    forecast: true,
    detail: '下一回合',
    outline: [[rect(2, 16, 8, 22)], [rect(10, 18.5, 14, 22)]],
    label: [5, 19],
  },
  { id: 'e', name: '走道 E', value: 22.4, unit: '°C', emphasis: 'muted', outline: [[rect(16, 13.5, 38, 15.5)]], label: [27, 14.5] },
  {
    id: 'f',
    name: '機櫃區 F',
    value: 29.6,
    unit: '°C',
    tone: 'danger',
    state: '超過上限',
    detail: '進氣 27.9 °C',
    group: 'north',
    outline: [[rect(16, 17, 26.5, 22)]],
    label: [21.25, 19.5],
  },
  { id: 'g', name: '機櫃區 G', value: 26.2, unit: '°C', detail: '進氣 24.4 °C', group: 'north', outline: [[rect(26.5, 17, 38, 22)]], label: [32.25, 19.5] },
  { id: 'h', name: '辦公區 H', value: null, outline: [[rect(8.5, 8.5, 14, 14)]], label: [11.25, 11.25] },
  {
    id: 'i',
    name: '管道間 I',
    value: 21.9,
    unit: '°C',
    emphasis: 'muted',
    tone: 'warning',
    state: '注意',
    outline: [[rect(9.5, 15, 14, 17.5)]],
    label: [11.75, 16.25],
  },
];

export const GROUPS: FloorPlanGroup[] = [
  { id: 'south', name: '南側機櫃列' },
  { id: 'north', name: '北側機櫃列' },
];

export const EDGES: FloorPlanEdge[] = [
  {
    a: 'f',
    b: 'g',
    segs: [
      [
        [26.5, 17],
        [26.5, 22],
      ],
    ],
  },
  {
    a: 'e',
    b: 'f',
    segs: [
      [
        [16, 16.25],
        [38, 16.25],
      ],
    ],
  },
];
