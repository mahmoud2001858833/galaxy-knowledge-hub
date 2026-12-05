import React, { useEffect, useState } from 'react';
import Editor, { type EditorProps } from '@monaco-editor/react';

/** محرر Monaco بيتحمّل من CDN (jsdelivr)، وبشبكات المدارس ممكن ينحجب فتطلع شاشة سوداء فاضية
 * (ملاحظة المدقق 6أ). إذا ما اشتغل المحرر خلال ثواني قليلة بنبدّل لمربع نص عادي بيشتغل دائماً. */
export function SafeCodeEditor(props: EditorProps & { height?: string }) {
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setFallback(true), 8000);
    return () => clearTimeout(t);
  }, [ready]);

  if (fallback && !ready) {
    return (
      <div className="relative">
        <textarea
          dir="ltr"
          spellCheck={false}
          value={props.value ?? ''}
          readOnly={Boolean(props.options?.readOnly)}
          onChange={(e) => props.onChange?.(e.target.value, undefined as never)}
          style={{ height: props.height ?? '450px' }}
          className="w-full resize-none bg-[#1e1e1e] p-3 font-mono text-[13px] leading-5 text-[#d4d4d4] outline-none"
          placeholder={props.options?.readOnly ? 'الكود المصحّح بيظهر هون' : 'ألصق الكود هون'}
        />
        <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/50 px-2 py-0.5 text-[10px] text-white/70">
          محرر مبسّط (المحرر المتقدم ما تحمّل على هالشبكة)
        </span>
      </div>
    );
  }

  return (
    <Editor
      {...props}
      loading={<div className="flex h-full items-center justify-center text-xs text-white/60">جاري تحميل المحرر…</div>}
      onMount={(editor, monaco) => { setReady(true); props.onMount?.(editor, monaco); }}
    />
  );
}

export default SafeCodeEditor;
