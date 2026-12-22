/**
 * Pure Python error explainer: translates common Python tracebacks and timeouts
 * into clear Modern Standard Arabic guidance with extracted line numbers.
 * No React and no path aliases so it can be unit-tested directly.
 */

export interface ExplainedError {
  title: string;
  text: string;
  line: number | null;
}

function extractLine(trace: string): number | null {
  // Prefer the last line reference inside student code (program.py, student.py, <string>, <exec>)
  const studentMatches = [...trace.matchAll(/File "(?:program\.py|student\.py|<string>|<exec>)", line (\d+)/g)];
  if (studentMatches.length > 0) {
    const n = Number(studentMatches[studentMatches.length - 1][1]);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  const anyMatches = [...trace.matchAll(/line (\d+)/gi)];
  if (anyMatches.length > 0) {
    const n = Number(anyMatches[anyMatches.length - 1][1]);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
}

function lastErrorLine(trace: string): string {
  const lines = trace
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines[lines.length - 1] ?? '';
}

export function explainError(trace: string): ExplainedError {
  const clean = trace.trim();
  const line = extractLine(clean);
  const last = lastErrorLine(clean);

  if (!clean || /timeout|timed\s*out|time-out/i.test(clean)) {
    return {
      title: 'تجاوز الوقت المسموح (حلقة لا نهائية محتملة)',
      text: 'استغرق تشغيل البرنامج وقتا أطول من المسموح فتوقف تلقائيا. راجع حلقات while وتأكد من وجود شرط يتغير داخل الحلقة ليوقف التكرار.',
      line,
    };
  }

  if (/IndentationError|TabError/.test(clean)) {
    return {
      title: 'خطأ في المسافات البادئة (IndentationError)',
      text: 'المسافات في بداية السطر غير منتظمة. استخدم 4 مسافات ثابتة داخل الجمل التي تلي النقطتين (:) مثل if وfor وwhile وdef، وتجنب خلط المسافات مع مفتاح Tab.',
      line,
    };
  }

  if (/SyntaxError/.test(clean)) {
    let extra = 'راجع الأقواس وعلامات التنصيص والنقطتين (:) في نهاية سطر if أو for أو while أو def.';
    if (/expected ':'/.test(last)) {
      extra = 'نسيت وضع النقطتين (:) في نهاية الجملة الشرطية أو الحلقة أو تعريف الدالة.';
    } else if (/unterminated string/i.test(last) || /EOL while scanning string/i.test(last)) {
      extra = 'فتحت علامة تنصيص لنص ولم تغلقها في السطر نفسه.';
    } else if (/was never closed/i.test(last) || /unexpected EOF/i.test(last)) {
      extra = 'هناك قوس مفتوح لم يُغلق. تحقق من تطابق الأقواس () و[] و{}.';
    } else if (/cannot assign to/.test(last)) {
      extra = 'استخدم (=) لإسناد قيمة إلى متغير، و(==) للمقارنة بين قيمتين.';
    }
    return {
      title: 'خطأ في صياغة الشيفرة (SyntaxError)',
      text: `كتب البرنامج بطريقة لا يفهمها مفسر بايثون. ${extra}`,
      line,
    };
  }

  if (/NameError/.test(clean)) {
    const m = clean.match(/name '([^']+)' is not defined/);
    const namePart = m ? ` الاسم «${m[1]}» غير معرّف.` : '';
    return {
      title: 'اسم غير معرّف (NameError)',
      text: `استخدمت متغيرا أو دالة قبل تعريفها، أو أخطأت في كتابة حروفها (تفرّق بايثون بين الحروف الكبيرة والصغيرة).${namePart}`,
      line,
    };
  }

  if (/ZeroDivisionError/.test(clean)) {
    return {
      title: 'القسمة على صفر (ZeroDivisionError)',
      text: 'حاول البرنامج القسمة على العدد صفر، وهذا غير ممكن رياضيا. تحقق من قيمة المقسوم عليه قبل القسمة.',
      line,
    };
  }

  if (/TypeError/.test(clean)) {
    let extra = 'تأكد من توافق أنواع البيانات قبل الجمع أو المقارنة، ومن عدد المعاملات المرسلة إلى الدالة.';
    if (/can only concatenate str|unsupported operand type/.test(clean)) {
      extra = 'حاولت دمج نص مع رقم مباشرة أو إجراء عملية حسابية بين نوعين مختلفين. حوّل الرقم إلى نص باستخدام str() أو حوّل النص إلى رقم باستخدام int() أو float().';
    } else if (/not callable/.test(clean)) {
      extra = 'حاولت استدعاء قيمة ليست دالة. تأكد أنك لم تسمّ متغيرا باسم دالة جاهزة مثل print أو len أو list.';
    } else if (/positional argument/.test(clean)) {
      extra = 'عدد القيم المرسلة إلى الدالة لا يطابق عدد المعاملات التي تنتظرها.';
    }
    return {
      title: 'خطأ في نوع البيانات (TypeError)',
      text: extra,
      line,
    };
  }

  if (/ValueError/.test(clean)) {
    let extra = 'القيمة الممرّرة من نوع صحيح لكنها غير صالحة لهذه العملية.';
    if (/invalid literal for int|could not convert string to float/.test(clean)) {
      extra = 'لا يمكن تحويل هذا النص إلى رقم لأنه يحتوي على حروف أو لأنه فارغ. تأكد من إدخال أرقام صحيحة في خانة المدخلات.';
    } else if (/not enough values to unpack|too many values to unpack/.test(clean)) {
      extra = 'عدد القيم عند التفكيك لا يساوي عدد المتغيرات في الجهة اليسرى.';
    }
    return {
      title: 'خطأ في القيمة (ValueError)',
      text: extra,
      line,
    };
  }

  if (/IndexError/.test(clean)) {
    return {
      title: 'فهرس خارج حدود القائمة (IndexError)',
      text: 'حاولت الوصول إلى موقع غير موجود في القائمة أو النص. تذكّر أن الترقيم في بايثون يبدأ من الصفر وينتهي عند (الطول - 1).',
      line,
    };
  }

  if (/KeyError/.test(clean)) {
    const m = clean.match(/KeyError:\s*(.+)/);
    const keyPart = m ? ` المفتاح المطلوب: ${m[1].trim()}.` : '';
    return {
      title: 'مفتاح غير موجود في القاموس (KeyError)',
      text: `بحثت عن مفتاح غير موجود في القاموس. راجع كتابة المفتاح أو استخدم الدالة get() لتجنب الخطأ.${keyPart}`,
      line,
    };
  }

  if (/AttributeError/.test(clean)) {
    return {
      title: 'خاصية أو دالة غير موجودة (AttributeError)',
      text: 'حاولت استدعاء خاصية أو طريقة لا يملكها هذا النوع من البيانات. راجع اسم الطريقة ونوع المتغير قبل النقطة.',
      line,
    };
  }

  if (/EOFError/.test(clean)) {
    return {
      title: 'نقص في المدخلات (EOFError)',
      text: 'استدعى البرنامج دالة input() لكن خانة المدخلات لا تحتوي على سطر كاف. أضف قيمة في كل سطر داخل خانة المدخلات ثم شغّل من جديد.',
      line,
    };
  }

  if (/RecursionError/.test(clean)) {
    return {
      title: 'تكرار ذاتي لا نهائي (RecursionError)',
      text: 'استدعت الدالة نفسها عددا كبيرا جدا من المرات دون شرط إيقاف واضح.',
      line,
    };
  }

  return {
    title: 'حدث خطأ أثناء التشغيل',
    text: 'راجع السطر المشار إليه وتحقّق من أسماء المتغيرات والأنواع وصياغة الأوامر، ثم اقرأ نص الخطأ الأصلي أدناه لمعرفة التفاصيل.',
    line,
  };
}
