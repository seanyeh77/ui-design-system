import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Forms', height: 420 };

const M = ['王小明', '李小華', '陳大同', '林美玲', '張志豪', '黃雅婷', '吳建宏', '周佳穎'].map((n) => ({ value: n, label: n }));

export default function Preview() {
  const [a, setA] = React.useState(['王小明', '李小華', '陳大同', '林美玲']);
  const [b, setB] = React.useState(['urgent']);
  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 420, minHeight: 380 }}>
      <UI.MultiSelect label="負責成員（只能從清單選）" options={M} value={a} onChange={setA} emptyText="找不到符合的成員" />
      <UI.MultiSelect
        label="標籤（可以新增）"
        creatable
        options={[
          { value: 'urgent', label: 'urgent' },
          { value: 'backend', label: 'backend' },
          { value: 'frontend', label: 'frontend' },
        ]}
        value={b}
        onChange={setB}
      />
    </div>
  );
}
