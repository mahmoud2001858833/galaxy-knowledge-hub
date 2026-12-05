/** فتح البحث الشامل من أي مكان بدون ما نستورد مكوّنه (بيتحمّل كسول). */
export const OPEN_SEARCH_EVENT = 'open-global-search';
export const openGlobalSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
