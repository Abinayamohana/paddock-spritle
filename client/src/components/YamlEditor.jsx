import React from 'react';
import Editor from '@monaco-editor/react';

export default function YamlEditor({ value, onChange, disabled }) {
  const handleEditorChange = (val) => {
    if (onChange) onChange(val);
  };

  return (
    <div className="border border-slate-200/80 rounded-2xl overflow-hidden shadow-premium bg-white">
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
          <span className="text-xs font-bold text-slate-500 font-mono">paddock.yml</span>
        </div>
        <span className="text-[10px] bg-slate-200 text-slate-500 font-bold uppercase px-2 py-0.5 rounded-md">
          YAML Editor
        </span>
      </div>

      <div className="relative">
        <Editor
          height="450px"
          defaultLanguage="yaml"
          language="yaml"
          theme="vs-light"
          value={value}
          onChange={handleEditorChange}
          loading={
            <div className="h-[450px] flex items-center justify-center bg-slate-50 text-xs font-bold text-slate-400">
              ⚡ Loading Monaco compiler...
            </div>
          }
          options={{
            readOnly: disabled,
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            fontFamily: "'Fira Code', 'Menlo', 'Monaco', 'Consolas', monospace",
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            insertSpaces: true,
            padding: { top: 12, bottom: 12 },
            scrollbar: {
              vertical: 'auto',
              horizontal: 'auto',
              alwaysConsumeMouseWheel: false
            }
          }}
        />
      </div>
    </div>
  );
}
