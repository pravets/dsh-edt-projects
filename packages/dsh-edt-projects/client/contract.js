// Клиентская сторона Remote-контракта панели.
//
// Файл рукописный: официальный Typert-генератор не применим к внешнему
// пакету (он ищет @Remote только внутри своего workspace). Экспортируем ровно
// то, что загрузчик модулей и ctx.remote.$mount() ожидают от ./remote:
// TYPERT_REMOTE с дескрипторами и индексом методов.
//
// Схемы и кодеки импортируются из общего `status-schema.js` — тех же, что
// регистрирует Host, поэтому клиент и Host валидируют одни и те же формы.

import { z } from 'zod';
import { createTypertRemoteInfo } from '@deepseek-ai/dsh-typert-protocol/remote-info';
import {
  EDT_STATUS_NAMESPACE,
  EDT_STATUS_PACKAGE,
  frameSchema,
  requestParameter,
  statusSchema,
  strictCodec,
} from './status-schema.js';

const spec = {
  package: EDT_STATUS_PACKAGE,
  methods: {
    [`${EDT_STATUS_NAMESPACE}/read`]: {
      service: 'edtStatus',
      description: 'Read the 1C project status for one Workspace Session.',
      invocation: { kind: 'direct' },
      parameters: [requestParameter('read', 'Workspace and Session to read.')],
      cancellation: { parameter: 'signal' },
      result: strictCodec(`${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/read:result`, statusSchema),
    },
    [`${EDT_STATUS_NAMESPACE}/follow`]: {
      service: 'edtStatus',
      description: 'Follow the 1C project status while the panel is visible.',
      mode: 'stream',
      invocation: { kind: 'direct' },
      parameters: [requestParameter('follow', 'Workspace and Session to follow.')],
      cancellation: { parameter: 'signal' },
      result: strictCodec(`${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/follow:result`, frameSchema),
    },
  },
};

/** Контракт для ctx.remote.$mount(); экспорт по умолчанию — требование загрузчика. */
export const TYPERT_REMOTE = createTypertRemoteInfo(spec, z);

export default TYPERT_REMOTE;
