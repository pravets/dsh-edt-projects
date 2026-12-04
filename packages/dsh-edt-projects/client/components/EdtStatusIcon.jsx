// Иконка панели: простая «плата/шестерёнка 1С», без зависимости от artwork DSH.

import React from 'react';

const h = React.createElement;

/**
 * Значок раздела «1С» в боковой навигации.
 * @param props.size - размер в пикселях (по умолчанию 16).
 */
export function EdtStatusIcon({ size = 16 } = {}) {
  return h(
    'svg',
    {
      viewBox: '0 0 16 16',
      width: size,
      height: size,
      'aria-hidden': true,
      focusable: false,
      style: { display: 'block' },
    },
    h('rect', {
      x: 1.5,
      y: 1.5,
      width: 13,
      height: 13,
      rx: 3,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.4,
    }),
    h('path', {
      d: 'M4.2 5.6h3.1v1.5H4.2zM4.2 8.9h3.1v1.5H4.2zM9.4 5.6c1.2 0 2.1.9 2.1 2.1s-.9 2.1-2.1 2.1',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.3,
      strokeLinecap: 'round',
    }),
  );
}
