import type { Lang } from '../config';
import { en } from './en';
import { type Messages, zh } from './zh';

const MESSAGES: Record<Lang, Messages> = { zh, en };

/** 取指定语言的语言包；体积很小，直接同步引入，客户端组件也可使用 */
export const getMessages = (lang: Lang): Messages => MESSAGES[lang];

export type { Messages };
