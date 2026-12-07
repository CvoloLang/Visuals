const en = {
  "diagramActions": "Diagram actions",
  "diagram": "Diagram",
  "viewSource": "View source",
  "downloadSVGLight": "Download SVG (light)",
  "downloadSVGDark": "Download SVG (dark)",
  "sourceCopied": "Source copied",
  "copyFailedSelectTheSourceManually": "Copy failed. Select the source manually.",
  "copyMarkdown": "Copy Markdown",
  "zoomAndPan": "Zoom and pan",
  "originalSize": "Original size",
  "fitToWidth": "Fit to width",
  "diagramSource": "Diagram source",
  "selectTheSourceManually": "Select the source manually",
  "copy": "Copy",
  "close": "Close",
  "viewControls": "View controls",
  "zoomOut": "Zoom out",
  "zoomIn": "Zoom in",
  "fit": "Fit",
  "fullscreen": "Fullscreen",
  "closeViewer": "Close viewer",
  "fullscreenUnavailable": "Fullscreen unavailable",
  "clearSelection": "Clear selection",
  "decrease": "Decrease",
  "increase": "Increase",
  "play": "Play",
  "pause": "Pause",
  "previousStep": "Previous step",
  "nextStep": "Next step",
  "firstStep": "First step",
  "lastStep": "Last step",
  "seekStep": "Seek step",
  "playbackSpeed": "Playback speed",
  "bit": "Bit ",
  "freeBlock": "Free block ",
  "used": "Used",
  "free": "Free",
  "allocateBlock": "Allocate block",
  "freeFirst": "Free first",
  "reset": "Reset",
  "previousPage": "Previous page",
  "nextPage": "Next page",
  "rows": "Rows",
  "length": "Length",
  "columns": "Columns",
  "elements": "Elements",
  "element": "Element ",
  "enterAnIntegerInThePermittedRange": "Enter an integer in the permitted range.",
  "fieldName": "Field name",
  "type": "Type",
  "dragFieldKeyboardUpAndDownArrows": "Drag field. Keyboard: up and down arrows.",
  "removeField": "Remove field",
  "addField": "Add field",
  "orderByAlignment": "Order by alignment",
  "useUniqueIdentifiersOfUpTo24": "Use unique identifiers of up to 24 characters.",
  "expectedUniqueTypeNameDeclarationsFromThe": "Expected unique Type Name; declarations from the type catalog.",
  "apply": "Apply",
  "alignment": "Align"
};
const ru: typeof en = {
  "diagramActions": "Действия со схемой",
  "diagram": "Схема",
  "viewSource": "Посмотреть исходник",
  "downloadSVGLight": "Скачать SVG (светлая)",
  "downloadSVGDark": "Скачать SVG (тёмная)",
  "sourceCopied": "Код скопирован",
  "copyFailedSelectTheSourceManually": "Не удалось скопировать. Выделите код вручную.",
  "copyMarkdown": "Копировать Markdown",
  "zoomAndPan": "Масштаб и перемещение",
  "originalSize": "Исходный размер",
  "fitToWidth": "Вписать в ширину",
  "diagramSource": "Исходник схемы",
  "selectTheSourceManually": "Выделите код вручную",
  "copy": "Копировать",
  "close": "Закрыть",
  "viewControls": "Управление видом",
  "zoomOut": "Уменьшить",
  "zoomIn": "Увеличить",
  "fit": "Вписать",
  "fullscreen": "Полноэкранный режим",
  "closeViewer": "Закрыть просмотр",
  "fullscreenUnavailable": "Полноэкранный режим недоступен",
  "clearSelection": "Снять выделение",
  "decrease": "Уменьшить",
  "increase": "Увеличить",
  "play": "Воспроизвести",
  "pause": "Пауза",
  "previousStep": "Предыдущий шаг",
  "nextStep": "Следующий шаг",
  "firstStep": "Первый шаг",
  "lastStep": "Последний шаг",
  "seekStep": "Перейти к шагу",
  "playbackSpeed": "Скорость воспроизведения",
  "bit": "Бит ",
  "freeBlock": "Освободить блок ",
  "used": "Занят",
  "free": "Свободен",
  "allocateBlock": "Выделить блок",
  "freeFirst": "Освободить первый",
  "reset": "Сбросить",
  "previousPage": "Предыдущая страница",
  "nextPage": "Следующая страница",
  "rows": "Строки",
  "length": "Длина",
  "columns": "Столбцы",
  "elements": "Элементы",
  "element": "Элемент ",
  "enterAnIntegerInThePermittedRange": "Введите целое число в допустимом диапазоне.",
  "fieldName": "Имя поля",
  "type": "Тип",
  "dragFieldKeyboardUpAndDownArrows": "Перетащить поле. Для клавиатуры: стрелки вверх и вниз.",
  "removeField": "Удалить поле",
  "addField": "Добавить поле",
  "orderByAlignment": "Упорядочить по выравниванию",
  "useUniqueIdentifiersOfUpTo24": "Допустимы уникальные идентификаторы до 24 символов.",
  "expectedUniqueTypeNameDeclarationsFromThe": "Ожидаются уникальные объявления Type Name; из каталога типов.",
  "apply": "Применить",
  "alignment": "Выравнивание"
};

export type DiagramMessages = typeof en;
export type DiagramLocale = string | { locale: string; messages?: Partial<DiagramMessages> };

/** Resolve a per-figure catalog; never mutate global renderer state. */
export function diagramMessages(locale: DiagramLocale): DiagramMessages {
  const id = typeof locale === 'string' ? locale : locale.locale;
  const result = { ...(id === 'ru' ? ru : en) };
  if (typeof locale !== 'string') {
    for (const key of Object.keys(result) as (keyof DiagramMessages)[]) {
      const value = locale.messages?.[key];
      if (typeof value === 'string') result[key] = value;
    }
  }
  return result;
}

/** Read the raw catalog retained on an interactive control. */
export function readDiagramMessages(source: string | undefined): DiagramMessages {
  if (!source) return diagramMessages('en');
  try { return diagramMessages({ locale: 'en', messages: JSON.parse(source) }); }
  catch { return diagramMessages('en'); }
}
