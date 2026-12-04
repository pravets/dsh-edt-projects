// Тесты логики поколений в useProjectStatus без рендеринга React.
//
// Сам хук требует React, но правило «поздний ответ не перезаписывает новый
// выбор» проверяемо на его основе: вынесенный контроллер поколений — та же
// логика, которой пользуется хук.
import test from 'node:test';
import assert from 'node:assert/strict';

import { createGenerationControl } from '../packages/dsh-edt-projects/client/generation.js';

test('смена поколения отменяет предыдущий запрос', () => {
  const control = createGenerationControl();
  const first = control.begin();
  assert.equal(first.signal.aborted, false);
  const second = control.begin();
  assert.equal(first.signal.aborted, true, 'старый запрос отменён');
  assert.equal(second.signal.aborted, false);
});

test('ответ старого поколения не принимается', () => {
  const control = createGenerationControl();
  const first = control.begin();
  control.begin();
  assert.equal(control.accepts(first), false);
});

test('ответ актуального поколения принимается', () => {
  const control = createGenerationControl();
  const current = control.begin();
  assert.equal(control.accepts(current), true);
});

test('stop отменяет текущее поколение и не принимает ответы', () => {
  const control = createGenerationControl();
  const current = control.begin();
  control.stop();
  assert.equal(current.signal.aborted, true);
  assert.equal(control.accepts(current), false);
});

test('повторный stop безопасен', () => {
  const control = createGenerationControl();
  control.stop();
  control.stop();
  const next = control.begin();
  assert.equal(next.signal.aborted, false, 'новое поколение после stop работает');
});
