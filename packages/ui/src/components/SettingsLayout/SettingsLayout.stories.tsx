import * as UI from '../../index';
import Preview from './SettingsLayout.preview';

export default { title: 'Pages/SettingsLayout', component: UI.SettingsLayout };

export const Default = { render: () => <Preview /> };

/** Many categories under group headings (the phone's tabs show no groups). */
export const Groups = {
  render: () => {
    const sec = (t: string) => <UI.SettingsSection title={t}>{t}的設定</UI.SettingsSection>;
    const cat = (id: string, label: string, group: string) => ({ id, label, group, content: sec(label) });
    return (
      <div style={{ padding: 20, height: 520, boxSizing: 'border-box', overflow: 'auto' }}>
        <UI.SettingsLayout
          urlSync={false}
          categories={[
            cat('accounts', '帳戶', '財務'),
            cat('budget', '預算', '財務'),
            cat('categories', '分類', '財務'),
            cat('sources', '資料來源', '資料與整合'),
            cat('export', '匯出', '資料與整合'),
            cat('look', '外觀', '個人化'),
            cat('notify', '通知', '個人化'),
            cat('security', '安全', '安全與帳號'),
            cat('account', '帳號', '安全與帳號'),
          ]}
        />
      </div>
    );
  },
};
