import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/en';

dayjs.extend(customParseFormat);

export type { Dayjs } from 'dayjs';
export default dayjs;
