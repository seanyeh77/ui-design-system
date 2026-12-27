import * as UI from '../../index';
import Preview from './TextField.preview';

export default { title: 'Forms/TextField', component: UI.TextField };

export const Default = { render: () => <Preview /> };

const LIMITS = [{ value: '30' }, { value: '60', label: '60 分（1 小時）' }, { value: '120', label: '120 分（2 小時）' }];

/** Common values in a list, and any other value typed, beside a Select in a form. */
export const Options = {
  render: () => (
    <UI.FormGrid>
      <UI.FormRow>
        <UI.TextField label="使用時間上限" unit="分" inputMode="numeric" defaultValue="60" options={LIMITS} hint="超過後自動關閉" />
        <UI.Select
          label="環境"
          value="prod"
          options={[
            { value: 'prod', label: '正式環境' },
            { value: 'staging', label: '測試環境' },
          ]}
        />
      </UI.FormRow>
      <UI.TextField label="閒置上限" unit="分" inputMode="numeric" defaultValue="0" options={LIMITS} error="至少 1 分" />
      <UI.TextField label="評分時間上限" unit="分" defaultValue="30" options={LIMITS} disabled />
    </UI.FormGrid>
  ),
};
